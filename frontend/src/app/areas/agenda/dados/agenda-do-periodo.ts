import { HttpErrorResponse } from '@angular/common/http';
import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, catchError, map, of, switchMap } from 'rxjs';
import { AgendaApi } from './agenda-api';
import type { SituacaoDaAgenda } from './conexao';
import type { Evento } from './evento';
import type { Periodo } from './periodo';

export type EstadoDaAgenda = 'carregando' | 'erro' | 'desconectada' | 'reconectar' | 'conteudo';

type Resposta = { eventos: Evento[] } | { falha: HttpErrorResponse };

/**
 * A conexão com o Google e os eventos do período pedido. Não é global: a tela a declara em
 * `providers`, para nada de uma sessão sobrar na outra.
 */
@Injectable()
export class AgendaDoPeriodo {
  private readonly api = inject(AgendaApi);
  private readonly destruido = inject(DestroyRef);

  private readonly situacaoAtual = signal<EstadoDaAgenda>('carregando');
  private readonly lista = signal<Evento[]>([]);
  private readonly conexaoConfirmada = signal(false);
  private readonly pedidos = new Subject<Periodo>();

  readonly estado = this.situacaoAtual.asReadonly();
  /** Os do período carregado; vazio enquanto não há resposta. */
  readonly eventos = this.lista.asReadonly();

  /** Com a conexão confirmada há períodos para navegar, mesmo que uma consulta falhe. */
  readonly conectada = this.conexaoConfirmada.asReadonly();

  private periodo: Periodo | null = null;

  constructor() {
    this.pedidos
      .pipe(
        // Um período novo cancela a consulta do anterior.
        switchMap((periodo) =>
          this.api.eventos(periodo).pipe(
            map((eventos): Resposta => ({ eventos })),
            catchError((falha: HttpErrorResponse) => of<Resposta>({ falha })),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((resposta) => this.receber(resposta));
  }

  abrir(periodo: Periodo): void {
    this.periodo = periodo;
    this.verificar();
  }

  /** Repetir o período que já está carregado, ou a caminho, não consulta de novo. */
  mostrar(periodo: Periodo): void {
    if (periodo.inicio !== this.periodo?.inicio || periodo.fim !== this.periodo.fim) {
      this.periodo = periodo;
      this.consultar();
    }
  }

  /** Depois de uma escrita: o que está na tela fica até a resposta nova chegar. */
  recarregar(): void {
    if (this.conectada() && this.periodo) {
      this.pedidos.next(this.periodo);
    }
  }

  tentarDeNovo(): void {
    if (this.conectada()) {
      this.consultar();
    } else {
      this.verificar();
    }
  }

  private verificar(): void {
    this.situacaoAtual.set('carregando');
    this.api
      .situacao()
      .pipe(takeUntilDestroyed(this.destruido))
      .subscribe({
        next: (situacao) => this.receberSituacao(situacao),
        error: () => this.situacaoAtual.set('erro'),
      });
  }

  private receberSituacao(situacao: SituacaoDaAgenda): void {
    this.conexaoConfirmada.set(situacao === 'CONECTADA');
    if (this.conectada()) {
      this.consultar();
    } else {
      this.situacaoAtual.set(situacao === 'RECONECTAR' ? 'reconectar' : 'desconectada');
    }
  }

  private consultar(): void {
    this.lista.set([]);
    this.situacaoAtual.set('carregando');
    this.pedidos.next(this.periodo!);
  }

  private receber(resposta: Resposta): void {
    if ('eventos' in resposta) {
      this.lista.set(resposta.eventos);
      this.situacaoAtual.set('conteudo');
      return;
    }
    const { status, error } = resposta.falha;
    const codigo = status === 409 ? (error as { codigo?: string } | null)?.codigo : undefined;
    if (codigo === 'AGENDA_DESCONECTADA' || codigo === 'AGENDA_RECONECTAR') {
      this.conexaoConfirmada.set(false);
      this.situacaoAtual.set(codigo === 'AGENDA_RECONECTAR' ? 'reconectar' : 'desconectada');
    } else {
      this.situacaoAtual.set('erro');
    }
  }
}
