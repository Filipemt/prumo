import { Signal, inject } from '@angular/core';
import { Observable, Subject, of, switchMap, take } from 'rxjs';
import { ExercicioNaTela } from './exercicios-na-tela';
import { GravacaoDeExercicios } from './gravacao-de-exercicios';

/**
 * Quando as marcações de uma tela podem sair. O que ela mostra pode estar velho depois de uma
 * falha ou de voltar a ficar visível: aí lê antes, e sem ter lido não envia.
 * Só na construção do estado do treino.
 */
export class EnvioDeMarcacoes {
  private readonly gravacao = inject(GravacaoDeExercicios);
  private readonly leituras = new Subject<boolean>();
  /** As confirmadas à espera da leitura em curso. */
  private readonly adiadas = new Map<number, number>();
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
    for (const [posicao, sessao] of this.adiadas) {
      if (conseguiu) {
        this.gravacao.enviar(sessao, posicao);
      } else {
        this.gravacao.naoEnviar(sessao, posicao);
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
      this.adiadas.set(posicao, sessao);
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

  /** A tela saiu e a leitura morre com ela; o que esperava não pode ficar sem envio. */
  sair(): void {
    for (const [posicao, sessao] of this.adiadas) {
      this.gravacao.enviar(sessao, posicao);
    }
    this.adiadas.clear();
  }
}
