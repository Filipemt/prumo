import { Signal, inject } from '@angular/core';
import { Observable, Subject, catchError, of, switchMap, take } from 'rxjs';
import { ExercicioNaTela } from './exercicios-na-tela';
import { GravacaoDeExercicios } from './gravacao-de-exercicios';
import { SessaoApi } from './sessao-api';

/**
 * Quando as marcações de uma tela podem sair. O que ela mostra pode estar velho depois de uma
 * falha ou de voltar a ficar visível: aí lê antes, e sem ter lido não envia.
 * Só na construção do estado do treino.
 */
export class EnvioDeMarcacoes {
  private readonly api = inject(SessaoApi);
  private readonly gravacao = inject(GravacaoDeExercicios);
  private readonly leituras = new Subject<boolean>();
  /** As confirmadas à espera da leitura em curso, com a carga de quando o foram. */
  private readonly adiadas = new Map<number, { sessao: number; carga: string }>();
  /** A tela voltou a ficar visível e ainda não leu. */
  private velho = false;

  constructor(
    private readonly lendo: Signal<boolean>,
    private readonly ler: () => void,
  ) {}

  voltou(): void {
    this.velho = true;
    this.ler();
  }

  leu(conseguiu: boolean): void {
    this.velho &&= !conseguiu;
    for (const [posicao, { sessao, carga }] of this.adiadas) {
      const atual = this.gravacao.pendente(sessao, posicao);
      if (!conseguiu) {
        this.gravacao.naoEnviar(sessao, posicao);
      } else if (!atual?.mudou.carga || atual.carga === carga) {
        // Outra carga digitada depois: o usuário ainda está no campo e vai confirmar ao sair.
        this.gravacao.enviar(sessao, posicao);
      }
    }
    this.adiadas.clear();
    this.leituras.next(conseguiu);
  }

  confirmar(sessao: number, posicao: number): void {
    const podeSerVelho = this.velho || this.gravacao.pendente(sessao, posicao)?.naoSalvou;
    if (podeSerVelho && !this.lendo()) {
      this.ler();
    }
    if (this.lendo()) {
      const { carga } = this.gravacao.pendente(sessao, posicao) ?? {};
      if (carga !== undefined) {
        this.adiadas.set(posicao, { sessao, carga });
      }
    } else {
      this.gravacao.enviar(sessao, posicao);
    }
  }

  /** Envia o que falta; emite `true` se nada ficou sem salvar. */
  salvarTudo(sessao: number, exercicios: ExercicioNaTela[]): Observable<boolean> {
    if ((this.velho || exercicios.some((e) => e.situacao === 'falhou')) && !this.lendo()) {
      this.ler();
    }
    const enviar = () => this.gravacao.enviarTudo(sessao);
    if (!this.lendo()) {
      return enviar();
    }
    return this.leituras.pipe(
      take(1),
      switchMap((conseguiu) => {
        const faltam = exercicios.filter((e) => this.gravacao.pendente(sessao, e.posicao));
        if (conseguiu || !faltam.length) {
          return enviar();
        }
        faltam.forEach((e) => this.gravacao.naoEnviar(sessao, e.posicao));
        return of(false);
      }),
    );
  }

  /**
   * A tela saiu e a leitura dela morre junto. Havendo o que espera por essa leitura, lê de novo por
   * conta própria: não envia sem ler nem deixa de enviar o que foi pedido.
   */
  sair(): void {
    if (!this.adiadas.size && !this.leituras.observed) {
      return;
    }
    this.api
      .hoje()
      .pipe(catchError(() => of(null)))
      .subscribe((hoje) => {
        hoje?.treinos.forEach(({ id, exercicios }) => this.gravacao.rebasear(id, exercicios));
        this.leu(!!hoje);
      });
  }
}
