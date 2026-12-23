import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { Categoria, TipoDeLancamento } from './resumo';

export type TipoEditavel = Exclude<TipoDeLancamento, 'AJUSTE_SALDO' | 'AJUSTE_INVESTIDO'>;

/** Corpo do POST e do PUT (contrato v3 da PRUMO-11). */
export interface PedidoDeLancamento {
  tipo: TipoEditavel;
  valor: number;
  /** Só no gasto. */
  categoriaId?: number;
  descricao: string;
  data: string;
}

const URL = '/api/financas/lancamentos';

/**
 * Categorias e escrita de lançamentos. O cabeçalho CSRF é posto pelo `HttpClient`. As respostas
 * de escrita trazem totais que a tela não usa: ela busca o resumo do mês aberto de novo.
 */
@Injectable({ providedIn: 'root' })
export class LancamentosApi {
  private readonly http = inject(HttpClient);

  private readonly versaoAtual = signal(0);
  /** Muda quando o que está gravado pode ter mudado: hora de buscar os valores de novo. */
  readonly versao = this.versaoAtual.asReadonly();

  private readonly falhas = signal<string[]>([]);
  /**
   * Escritas que falharam com o formulário já fechado. Só `dispensarFalhas` as apaga: trocar de
   * tela ou gravar outro lançamento não.
   */
  readonly falhasTardias = this.falhas.asReadonly();

  categorias(): Observable<Categoria[]> {
    return this.http.get<Categoria[]>('/api/financas/categorias');
  }

  criar(pedido: PedidoDeLancamento): Observable<unknown> {
    return this.gravando(this.http.post(URL, pedido));
  }

  editar(id: number, pedido: PedidoDeLancamento): Observable<unknown> {
    return this.gravando(this.http.put(`${URL}/${id}`, pedido));
  }

  excluir(id: number): Observable<unknown> {
    return this.gravando(this.http.delete(`${URL}/${id}`));
  }

  avisarFalha(mensagem: string): void {
    this.falhas.update((falhas) => [...falhas, mensagem]);
    this.atualizar();
  }

  dispensarFalhas(): void {
    this.falhas.set([]);
  }

  private atualizar(): void {
    this.versaoAtual.update((versao) => versao + 1);
  }

  private gravando(escrita: Observable<unknown>): Observable<unknown> {
    return escrita.pipe(
      tap({
        next: () => this.atualizar(),
        // O 404 diz que a lista na tela está velha.
        error: (erro: HttpErrorResponse) => {
          if (erro.status === 404) {
            this.atualizar();
          }
        },
      }),
    );
  }
}
