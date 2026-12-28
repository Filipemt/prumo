import { HttpErrorResponse } from '@angular/common/http';
import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable, Subject, catchError, forkJoin, of, switchMap, take } from 'rxjs';
import { exerciciosNaTela } from './exercicios-na-tela';
import { Falha, Acao, superada } from './falha';
import { Ficha, Semana } from './ficha';
import { Gravado, GravacaoDeExercicios } from './gravacao-de-exercicios';
import { relerAoVoltar } from './reler-ao-voltar';
import { SessaoApi } from './sessao-api';
import { Hoje, Treino } from './sessao-de-treino';
import { TreinoApi } from './treino-api';
import { TrocaDeFicha } from './troca-de-ficha';

export type Situacao = 'em-andamento' | 'concluido' | 'antes' | 'descanso' | 'sem-fichas';
export type { Acao, Falha };

/**
 * O treino do dia e o que se faz com ele. Não é global: a tela o declara em `providers`.
 */
@Injectable()
export class TreinoDoDia {
  private readonly api = inject(SessaoApi);
  private readonly treinoApi = inject(TreinoApi);
  private readonly gravacao = inject(GravacaoDeExercicios);

  private readonly dados = signal<{ hoje: Hoje; fichas: Ficha[]; semana: Semana } | null>(null);
  private readonly falhouAoLer = signal(false);
  private readonly lendo = signal(false);
  private readonly troca = new TrocaDeFicha();
  private readonly correcaoPedida = signal(false);
  private readonly andamento = signal<Acao | null>(null);
  private readonly aviso = signal<Falha | null>(null);
  private readonly leituras = new Subject<void>();
  private saiu = false;
  /** As confirmadas durante uma leitura: só saem depois de ela trazer o que o servidor tem. */
  private readonly adiadas = new Set<number>();
  private readonly lidas = new Subject<void>();

  readonly estado = computed(() =>
    this.dados() ? 'conteudo' : this.falhouAoLer() ? 'erro' : 'carregando',
  );
  readonly enviando = this.andamento.asReadonly();
  /** A falha da última ação, enquanto ainda for verdade. */
  readonly falha = computed(() => {
    const falha = this.aviso();
    return falha && !superada(falha, this.situacao(), this.temPendencia()) ? falha : null;
  });
  readonly fichas = computed(() => this.dados()?.fichas ?? []);
  readonly semana = computed(() => this.dados()?.semana ?? null);
  /** O dia de hoje, como a API o diz. */
  readonly dia = computed(() => this.dados()?.hoje.dia ?? '');
  /** Se a ficha trocada ainda está sendo buscada ou a busca falhou. */
  readonly escolhendo = this.troca.andamento;
  /** O em andamento ou, sem ele, o mais recente de hoje. */
  readonly treino = computed<Treino | null>(() => {
    const treinos = this.dados()?.hoje.treinos ?? [];
    return treinos.find((treino) => !treino.fim) ?? treinos[0] ?? null;
  });
  /** A ficha que "Iniciar treino" vai usar: a escolhida ou, sem treino hoje, a do dia. */
  readonly previa = computed(
    () => this.troca.escolhida() ?? (this.treino() ? null : (this.dados()?.hoje.ficha ?? null)),
  );
  readonly situacao = computed<Situacao | null>(() => {
    if (!this.dados()) {
      return null;
    }
    const treino = this.treino();
    if (treino && !treino.fim) {
      return 'em-andamento';
    }
    if (this.previa()) {
      return 'antes';
    }
    if (treino) {
      return 'concluido';
    }
    return this.fichas().length ? 'descanso' : 'sem-fichas';
  });
  readonly exercicios = computed(() => exerciciosNaTela(this.treino(), this.gravacao.pendentes()));
  readonly feitos = computed(() => this.exercicios().filter((e) => e.feito).length);
  /** O concluído fica aberto para correção enquanto houver o que não foi salvo. */
  readonly corrigindo = computed(
    () => this.situacao() === 'concluido' && (this.correcaoPedida() || this.temPendencia()),
  );

  constructor() {
    const destruido = inject(DestroyRef);
    destruido.onDestroy(() => {
      this.saiu = true;
      // A leitura morre com a tela; o que esperava por ela não pode ficar sem envio.
      this.enviarAdiadas();
    });
    relerAoVoltar(() => {
      if (this.dados()) {
        this.carregar();
      }
    });
    this.leituras
      .pipe(
        // Uma leitura nova cancela a anterior.
        switchMap(() =>
          forkJoin({
            hoje: this.api.hoje(),
            fichas: this.treinoApi.fichas(),
            semana: this.treinoApi.semana(),
          }).pipe(catchError(() => of(null))),
        ),
        takeUntilDestroyed(destruido),
      )
      .subscribe((dados) => {
        this.lendo.set(false);
        // Se a releitura falhar, o que já estava na tela continua.
        this.falhouAoLer.set(!dados);
        if (dados) {
          this.dados.set(dados);
          this.troca.conferir(dados.fichas);
          for (const { id, exercicios } of dados.hoje.treinos) {
            this.gravacao.rebasear(id, exercicios);
          }
        }
        this.enviarAdiadas();
        this.lidas.next();
      });
    this.gravacao.gravados.pipe(takeUntilDestroyed()).subscribe((gravado) => this.aplicar(gravado));
    this.gravacao.desatualizado.pipe(takeUntilDestroyed()).subscribe(({ detalhe }) => {
      if (detalhe) {
        this.aviso.set({ acao: 'marcar', detalhe });
      }
      this.carregar();
    });
  }

  carregar(): void {
    this.falhouAoLer.set(false);
    this.lendo.set(true);
    this.leituras.next();
  }

  /** Troca a ficha do dia. */
  escolher(fichaId: number): void {
    const ficha = this.fichas().find((f) => f.id === fichaId);
    if (ficha) {
      this.troca.pedir(ficha);
    }
  }

  cancelarEscolha(): void {
    this.troca.cancelar();
  }

  dispensarFalha(): void {
    this.aviso.set(null);
  }

  corrigir(): void {
    this.dispensarFalha();
    this.correcaoPedida.set(true);
  }

  /** Só volta ao resumo com tudo salvo. */
  terminarCorrecao(): void {
    const { id } = this.treino()!;
    this.executar('corrigir', this.salvarTudo(id), (salvo) => {
      if (salvo) {
        this.correcaoPedida.set(false);
      } else {
        this.aviso.set({ acao: 'corrigir', pendentes: true });
      }
    });
  }

  tentarDeNovo(): void {
    this.fixarCorrecao();
    for (const { posicao, situacao } of this.exercicios()) {
      if (situacao === 'falhou') {
        this.confirmar(posicao);
      }
    }
  }

  marcar(posicao: number, feito: boolean): void {
    this.anotar(posicao, { feito });
    this.confirmar(posicao);
  }

  /** A cada tecla no campo da carga; o envio é no `confirmar`. */
  digitar(posicao: number, carga: string): void {
    this.anotar(posicao, { carga });
  }

  /** Envia o exercício, se houver o que salvar. Também é o "tentar de novo". */
  confirmar(posicao: number): void {
    const { id } = this.treino()!;
    // Depois de uma falha o campo não mexido pode estar velho: lê antes de reenviar.
    if (this.gravacao.pendente(id, posicao)?.naoSalvou && !this.lendo()) {
      this.carregar();
    }
    if (this.lendo()) {
      this.adiadas.add(posicao);
    } else {
      this.gravacao.enviar(id, posicao);
    }
  }

  iniciar(fichaId: number): void {
    this.executar('iniciar', this.api.iniciar(fichaId), (treino) => {
      this.troca.esquecer();
      this.correcaoPedida.set(false);
      this.mudarTreinos((treinos) => [treino, ...treinos]);
    });
  }

  /** Só conclui depois de salvar o que falta. */
  concluir(): void {
    const { id } = this.treino()!;
    const conclusao = this.salvarTudo(id).pipe(
      switchMap((salvo) => (salvo ? this.api.concluir(id) : of(null))),
    );
    this.executar('concluir', conclusao, (treino) => {
      if (treino) {
        this.mudarTreinos((treinos) => treinos.map((t) => (t.id === id ? treino : t)));
      } else {
        this.aviso.set({ acao: 'concluir', pendentes: true });
      }
    });
  }

  descartar(): void {
    const { id } = this.treino()!;
    const descarte = this.api.descartar(id).pipe(
      catchError((erro: HttpErrorResponse) => {
        // Já descartado, aqui ou em outro aparelho.
        if (erro.status === 404) {
          return of(null);
        }
        throw erro;
      }),
    );
    this.executar('descartar', descarte, () => {
      this.gravacao.esquecer(id);
      this.mudarTreinos((treinos) => treinos.filter((treino) => treino.id !== id));
    });
  }

  /** Envia o que falta; havendo o que já falhou ou uma leitura em curso, lê primeiro. */
  private salvarTudo(sessao: number): Observable<boolean> {
    const falhou = this.exercicios().some((e) => e.situacao === 'falhou');
    if (falhou && !this.lendo()) {
      this.carregar();
    }
    const enviar = () => this.gravacao.enviarTudo(sessao);
    return this.lendo() ? this.lidas.pipe(take(1), switchMap(enviar)) : enviar();
  }

  private enviarAdiadas(): void {
    const id = this.treino()?.id;
    for (const posicao of this.adiadas) {
      this.gravacao.enviar(id!, posicao);
    }
    this.adiadas.clear();
  }

  private temPendencia(): boolean {
    const id = this.treino()?.id;
    return [...this.gravacao.pendentes().values()].some((marcacao) => marcacao.sessao === id);
  }

  /** Aberta por causa de uma falha, a correção não pode fechar sozinha no meio do uso. */
  private fixarCorrecao(): void {
    if (this.situacao() === 'concluido') {
      this.correcaoPedida.set(true);
    }
  }

  private anotar(posicao: number, mudanca: { feito?: boolean; carga?: string }): void {
    this.fixarCorrecao();
    const atual = this.exercicios().find((e) => e.posicao === posicao)!;
    const { feito, carga } = { ...atual, ...mudanca };
    this.gravacao.anotar(
      this.treino()!.id,
      posicao,
      { feito, carga },
      { ...('feito' in mudanca && { feito: true }), ...('carga' in mudanca && { carga: true }) },
    );
  }

  private executar<Resposta>(
    acao: Acao,
    pedido: Observable<Resposta>,
    aplicar: (resposta: Resposta) => void,
  ): void {
    if (this.andamento()) {
      return;
    }
    this.andamento.set(acao);
    this.aviso.set(null);
    // Sem cancelar ao sair da tela: o pedido pode já ter sido gravado.
    pedido.subscribe({
      next: (resposta) => {
        this.andamento.set(null);
        aplicar(resposta);
        if (this.saiu) {
          this.gravacao.avisarMudanca();
        }
        // Uma leitura pedida antes da gravação traria o estado antigo.
        if (this.lendo()) {
          this.carregar();
        }
      },
      error: (erro: HttpErrorResponse) => {
        this.andamento.set(null);
        const detalhe = (erro.error as { detail?: string } | null)?.detail;
        const explica = erro.status === 404 || erro.status === 409;
        this.aviso.set(explica && detalhe ? { acao, detalhe } : { acao });
        // O pedido pode ter sido gravado, ou o treino mudou em outro aparelho.
        if (erro.status !== 401) {
          this.carregar();
          if (this.saiu) {
            this.gravacao.avisarMudanca();
          }
        }
      },
    });
  }

  private aplicar({ sessao, exercicio }: Gravado): void {
    this.mudarTreinos((treinos) =>
      treinos.map((treino) =>
        treino.id === sessao
          ? {
              ...treino,
              exercicios: treino.exercicios.map((e) =>
                e.posicao === exercicio.posicao ? exercicio : e,
              ),
            }
          : treino,
      ),
    );
    if (this.lendo()) {
      this.carregar();
    }
  }

  private mudarTreinos(mudar: (treinos: Treino[]) => Treino[]): void {
    this.dados.update(
      (dados) => dados && { ...dados, hoje: { ...dados.hoje, treinos: mudar(dados.hoje.treinos) } },
    );
  }
}
