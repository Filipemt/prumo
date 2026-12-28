import { HttpErrorResponse } from '@angular/common/http';
import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable, Subject, catchError, forkJoin, map, of, switchMap } from 'rxjs';
import { textoDaCarga } from './carga';
import { Ficha } from './ficha';
import { Gravado, GravacaoDeExercicios, Marcacao } from './gravacao-de-exercicios';
import { SessaoApi } from './sessao-api';
import { FichaDeHoje, Hoje, Treino } from './sessao-de-treino';
import { TreinoApi } from './treino-api';

export type Situacao = 'em-andamento' | 'concluido' | 'antes' | 'descanso' | 'sem-fichas';
export type Acao = 'iniciar' | 'concluir' | 'descartar';

export interface Falha {
  acao: Acao;
  /** A mensagem da API, quando ela explica o que houve. */
  detalhe?: string;
  /** Há marcações que não foram salvas. */
  pendentes?: true;
}

/** A ficha escolhida no lugar da prevista para hoje. */
type Escolha = { estado: 'carregando' | 'erro' } | { estado: 'pronta'; ficha: FichaDeHoje };

/**
 * O treino do dia e o que se faz com ele. Não é global: a tela o declara em `providers`.
 */
@Injectable()
export class TreinoDoDia {
  private readonly api = inject(SessaoApi);
  private readonly treinoApi = inject(TreinoApi);
  private readonly gravacao = inject(GravacaoDeExercicios);

  private readonly dados = signal<{ hoje: Hoje; fichas: Ficha[] } | null>(null);
  private readonly falhouAoLer = signal(false);
  private readonly lendo = signal(false);
  private readonly escolha = signal<Escolha | null>(null);
  private readonly andamento = signal<Acao | null>(null);
  private readonly aviso = signal<Falha | null>(null);
  private readonly leituras = new Subject<void>();
  private readonly escolhas = new Subject<Ficha | null>();

  readonly estado = computed(() =>
    this.dados() ? 'conteudo' : this.falhouAoLer() ? 'erro' : 'carregando',
  );
  readonly enviando = this.andamento.asReadonly();
  readonly falha = this.aviso.asReadonly();
  readonly fichas = computed(() => this.dados()?.fichas ?? []);
  readonly escolhendo = computed(() => {
    const estado = this.escolha()?.estado;
    return estado === 'carregando' || estado === 'erro' ? estado : null;
  });

  /** O em andamento ou, sem ele, o mais recente de hoje. */
  readonly treino = computed<Treino | null>(() => {
    const treinos = this.dados()?.hoje.treinos ?? [];
    return treinos.find((treino) => !treino.fim) ?? treinos[0] ?? null;
  });
  /** A ficha que "Iniciar treino" vai usar: a escolhida ou, sem treino hoje, a do dia. */
  readonly previa = computed(() => {
    const escolha = this.escolha();
    if (escolha?.estado === 'pronta') {
      return { ficha: escolha.ficha };
    }
    const ficha = this.treino() ? null : this.dados()?.hoje.ficha;
    return ficha ? { ficha } : null;
  });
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
  /** Os do treino, com o que ainda não foi salvo por cima do que a API tem. */
  readonly exercicios = computed(() => {
    const treino = this.treino();
    const pendentes = this.gravacao.pendentes();
    return (treino?.exercicios ?? []).map((exercicio) => {
      const pendente: Marcacao | undefined = pendentes.get(`${treino!.id}/${exercicio.posicao}`);
      const situacao = pendente?.situacao;
      return {
        ...exercicio,
        feito: pendente ? pendente.feito : exercicio.feito,
        carga: pendente ? pendente.carga : textoDaCarga(exercicio.carga),
        situacao: !situacao || situacao === 'digitando' ? null : situacao,
        erro: pendente?.erro,
      };
    });
  });
  readonly feitos = computed(() => this.exercicios().filter((e) => e.feito).length);

  constructor() {
    const destruido = inject(DestroyRef);
    this.leituras
      .pipe(
        // Uma leitura nova cancela a anterior.
        switchMap(() =>
          forkJoin({ hoje: this.api.hoje(), fichas: this.treinoApi.fichas() }).pipe(
            catchError(() => of(null)),
          ),
        ),
        takeUntilDestroyed(destruido),
      )
      .subscribe((dados) => {
        this.lendo.set(false);
        // Se a releitura falhar, o que já estava na tela continua.
        this.falhouAoLer.set(!dados);
        if (dados) {
          this.dados.set(dados);
        }
      });
    this.escolhas
      .pipe(
        // A escolha mais nova cancela a anterior.
        switchMap((ficha) => (ficha ? this.comUltimaCarga(ficha) : of(null))),
        takeUntilDestroyed(destruido),
      )
      .subscribe((escolha) => this.escolha.set(escolha));
    this.gravacao.gravados.pipe(takeUntilDestroyed()).subscribe((gravado) => this.aplicar(gravado));
    this.gravacao.recusados.pipe(takeUntilDestroyed()).subscribe(() => this.carregar());
  }

  carregar(): void {
    this.falhouAoLer.set(false);
    this.lendo.set(true);
    this.leituras.next();
  }

  /** Troca a ficha do dia, ou escolhe uma no descanso e depois de um treino concluído. */
  escolher(fichaId: number): void {
    const ficha = this.fichas().find((f) => f.id === fichaId);
    if (ficha) {
      this.escolha.set({ estado: 'carregando' });
      this.escolhas.next(ficha);
    }
  }

  desistirDaEscolha(): void {
    this.escolhas.next(null);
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
    this.gravacao.enviar(this.treino()!.id, posicao);
  }

  iniciar(fichaId: number): void {
    this.executar('iniciar', this.api.iniciar(fichaId), (treino) => {
      this.desistirDaEscolha();
      this.mudarTreinos((treinos) => [treino, ...treinos]);
    });
  }

  /** Só conclui depois de salvar o que falta. */
  concluir(): void {
    const { id } = this.treino()!;
    const conclusao = this.gravacao
      .enviarTudo(id)
      .pipe(switchMap((salvo) => (salvo ? this.api.concluir(id) : of(null))));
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

  private anotar(posicao: number, mudanca: { feito?: boolean; carga?: string }): void {
    const atual = this.exercicios().find((e) => e.posicao === posicao)!;
    const { feito, carga } = { ...atual, ...mudanca };
    this.gravacao.anotar(this.treino()!.id, posicao, { feito, carga });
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
        }
      },
    });
  }

  private comUltimaCarga(ficha: Ficha): Observable<Escolha> {
    const comPeso = ficha.exercicios.filter((e) => !e.pesoDoCorpo).map((e) => e.exercicioId);
    const ids = [...new Set(comPeso)];
    const leitura = ids.length
      ? forkJoin(
          ids.map((id) => this.api.ultimaCarga(id).pipe(map((carga) => [id, carga] as const))),
        )
      : of([]);
    return leitura.pipe(
      map((cargas): Escolha => {
        const porId = new Map<number, number | null>(cargas);
        const exercicios = ficha.exercicios.map((exercicio) => ({
          ...exercicio,
          ultimaCarga: porId.get(exercicio.exercicioId) ?? null,
        }));
        return { estado: 'pronta', ficha: { ...ficha, exercicios } };
      }),
      catchError(() => of<Escolha>({ estado: 'erro' })),
    );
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
