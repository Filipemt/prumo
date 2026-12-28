import { HttpErrorResponse } from '@angular/common/http';
import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { EMPTY, Observable, Subject, catchError, concatMap, of, switchMap, tap } from 'rxjs';
import { PedidoDeEdicao, PedidoDeTarefa, Tarefa, TarefasDoDia, TipoDeTarefa } from './tarefa';
import { TarefasApi } from './tarefas-api';

export type EstadoDaLista = 'carregando' | 'erro' | 'conteudo';

/** A falha de uma ação sem formulário: marcar ou reordenar. */
export interface FalhaNaLista {
  titulo: string;
  texto?: string;
}

const SECAO = { DIARIA: 'diarias', AVULSA: 'avulsas' } as const;

const REPETIR = 'Verifique a conexão e tente de novo.';

/** Uma troca de ordem na fila: a nova, a anterior e as falhas da seção quando foi pedida. */
interface Ordem {
  tipo: TipoDeTarefa;
  ids: number[];
  antes: number[];
  falhas: number;
}

/**
 * As tarefas de hoje e o que se faz com elas. Não é global: quem mostra tarefas a declara em
 * `providers`, para nada de uma sessão sobrar na outra. A ordem das seções é a da API.
 */
@Injectable()
export class ListaDeTarefas {
  private readonly api = inject(TarefasApi);

  private readonly dados = signal<TarefasDoDia | null>(null);
  private readonly falhouAoLer = signal(false);
  private readonly lendo = signal(false);
  private readonly aviso = signal<FalhaNaLista | null>(null);
  /** As marcadas que ainda esperam resposta. */
  private readonly marcando = new Set<number>();

  readonly estado = computed<EstadoDaLista>(() =>
    this.dados() ? 'conteudo' : this.falhouAoLer() ? 'erro' : 'carregando',
  );
  readonly dia = computed(() => this.dados()?.dia ?? '');
  readonly diarias = computed(() => this.dados()?.diarias ?? []);
  readonly avulsas = computed(() => this.dados()?.avulsas ?? []);
  readonly falha = this.aviso.asReadonly();

  private readonly leituras = new Subject<void>();
  private readonly ordens = new Subject<Ordem>();
  /** Quantas ordens de cada seção já falharam. */
  private readonly falhasDeOrdem = { DIARIA: 0, AVULSA: 0 };

  constructor() {
    const destruido = inject(DestroyRef);
    this.leituras
      .pipe(
        // Uma leitura nova cancela a anterior.
        switchMap(() => this.api.doDia().pipe(catchError(() => of(null)))),
        takeUntilDestroyed(destruido),
      )
      .subscribe((resposta) => {
        this.lendo.set(false);
        // Se a releitura falhar, o que já estava na tela continua.
        this.falhouAoLer.set(!resposta);
        if (resposta) {
          this.dados.set(resposta);
        }
      });
    // Uma de cada vez: duas trocas seguidas não podem chegar fora de ordem. Sem cancelar ao
    // fechar a tela, porque o que foi arrastado precisa ser gravado.
    this.ordens.pipe(concatMap((ordem) => this.gravarOrdem(ordem))).subscribe();
  }

  carregar(): void {
    this.falhouAoLer.set(false);
    this.lendo.set(true);
    this.leituras.next();
  }

  criar(pedido: PedidoDeTarefa): Observable<Tarefa> {
    this.dispensarFalha();
    return this.gravando(this.api.criar(pedido), (tarefa) => this.guardar(tarefa));
  }

  editar({ id }: Tarefa, pedido: PedidoDeEdicao): Observable<Tarefa> {
    this.dispensarFalha();
    return this.gravando(this.api.editar(id, pedido), (tarefa) => this.guardar(tarefa));
  }

  remover({ id, tipo }: Tarefa): Observable<unknown> {
    this.dispensarFalha();
    return this.gravando(this.api.remover(id), () =>
      this.mudarSecao(tipo, (tarefas) => tarefas.filter((tarefa) => tarefa.id !== id)),
    );
  }

  /** Marca ou desmarca na hora; se a API não aceitar, volta ao que era. */
  alternar(tarefa: Tarefa): void {
    const { id, titulo, concluida } = tarefa;
    if (this.marcando.has(id)) {
      return;
    }
    this.marcando.add(id);
    this.dispensarFalha();
    this.marcar(tarefa, !concluida);
    this.api.concluir(id, this.dia(), !concluida).subscribe({
      next: (gravada) => {
        this.marcando.delete(id);
        this.guardar(gravada);
        this.relerSeLendo();
      },
      error: (erro: HttpErrorResponse) => {
        this.marcando.delete(id);
        this.marcar(tarefa, concluida);
        const acao = concluida ? 'desmarcar' : 'marcar';
        this.avisar(erro, `Não foi possível ${acao} “${titulo}”.`);
        this.carregar();
      },
    });
  }

  /** `ids` é a seção inteira, na ordem nova. */
  reordenar(tipo: TipoDeTarefa, ids: number[]): void {
    const antes = this.dados()?.[SECAO[tipo]].map((tarefa) => tarefa.id) ?? [];
    this.dispensarFalha();
    this.ordenar(tipo, ids);
    this.ordens.next({ tipo, ids, antes, falhas: this.falhasDeOrdem[tipo] });
  }

  dispensarFalha(): void {
    this.aviso.set(null);
  }

  /**
   * Pedida antes de uma falha na seção, a ordem partiu da que não foi gravada: não é enviada, e a
   * tela fica na última que a API aceitou.
   */
  private gravarOrdem({ tipo, ids, antes, falhas }: Ordem): Observable<unknown> {
    if (falhas !== this.falhasDeOrdem[tipo]) {
      return EMPTY;
    }
    return this.api.reordenar(tipo, ids).pipe(
      tap(() => this.relerSeLendo()),
      catchError((erro: HttpErrorResponse) => {
        this.falhasDeOrdem[tipo]++;
        this.ordenar(tipo, antes);
        this.avisar(erro, 'Não foi possível salvar a nova ordem.');
        this.carregar();
        return EMPTY;
      }),
    );
  }

  private gravando<Resposta>(
    escrita: Observable<Resposta>,
    aplicar: (resposta: Resposta) => void,
  ): Observable<Resposta> {
    return escrita.pipe(
      tap({
        next: (resposta) => {
          aplicar(resposta);
          this.relerSeLendo();
        },
        // Fora a recusa de um campo, a lista pode estar velha, ou o pedido pode ter sido gravado.
        error: (erro: HttpErrorResponse) => {
          if (erro.status !== 400 && erro.status !== 401) {
            this.carregar();
          }
        },
      }),
    );
  }

  /** Uma leitura pedida antes da gravação traria o estado antigo. */
  private relerSeLendo(): void {
    if (this.lendo()) {
      this.carregar();
    }
  }

  /** Nos 404 e 409 a mensagem da API diz o que houve. */
  private avisar({ status, error }: HttpErrorResponse, titulo: string): void {
    const detalhe = (error as { detail?: string } | null)?.detail;
    const daApi = (status === 404 || status === 409) && detalhe;
    this.aviso.set(daApi ? { titulo: detalhe } : { titulo, texto: REPETIR });
  }

  /** No lugar em que já está; a nova vai para o fim. */
  private guardar(nova: Tarefa): void {
    this.mudarSecao(nova.tipo, (tarefas) =>
      tarefas.some((tarefa) => tarefa.id === nova.id)
        ? tarefas.map((tarefa) => (tarefa.id === nova.id ? nova : tarefa))
        : [...tarefas, nova],
    );
  }

  private marcar({ id, tipo }: Tarefa, concluida: boolean): void {
    this.mudarSecao(tipo, (tarefas) =>
      tarefas.map((tarefa) => (tarefa.id === id ? { ...tarefa, concluida } : tarefa)),
    );
  }

  private ordenar(tipo: TipoDeTarefa, ids: number[]): void {
    this.mudarSecao(tipo, (tarefas) =>
      [...tarefas].sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id)),
    );
  }

  private mudarSecao(tipo: TipoDeTarefa, mudar: (tarefas: Tarefa[]) => Tarefa[]): void {
    const secao = SECAO[tipo];
    this.dados.update((dados) => dados && { ...dados, [secao]: mudar(dados[secao]) });
  }
}
