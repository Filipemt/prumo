import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { Categoria, Lancamento, TipoDeLancamento } from './resumo';

export type TipoEditavel = Exclude<TipoDeLancamento, 'AJUSTE_SALDO' | 'AJUSTE_INVESTIDO'>;

/** Corpo do POST e do PUT (contrato v4: o v3 da PRUMO-11 mais a chave no POST). */
export interface PedidoDeLancamento {
  tipo: TipoEditavel;
  valor: number;
  /** Só no gasto. */
  categoriaId?: number;
  descricao: string;
  data: string;
}

export type TipoDeAjuste = Exclude<TipoDeLancamento, TipoEditavel>;

/** Quanto há de verdade agora; a diferença e a data são do backend (contrato da PRUMO-15). */
export interface PedidoDeAjuste {
  tipo: TipoDeAjuste;
  valorReal: number;
}

export interface RespostaDoAjuste {
  /** `null` quando o valor já era o informado: nada foi criado. */
  lancamento: Lancamento | null;
}

export interface PaginaDeLancamentos {
  itens: Lancamento[];
  totalItens: number;
  totalPaginas: number;
}

const URL = '/api/financas/lancamentos';

/**
 * Listagem, categorias e escrita de lançamentos. O cabeçalho CSRF é posto pelo `HttpClient`. As respostas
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

  /** Uma página dos lançamentos do mês, do mais recente para o mais antigo. */
  pagina(mes: string, pagina: number, tamanho: number): Observable<PaginaDeLancamentos> {
    return this.http.get<PaginaDeLancamentos>(URL, { params: { mes, pagina, tamanho } });
  }

  categorias(): Observable<Categoria[]> {
    return this.http.get<Categoria[]>('/api/financas/categorias');
  }

  /** Repetir com a mesma `chave` não grava de novo (contrato v4). */
  criar(pedido: PedidoDeLancamento, chave: string): Observable<unknown> {
    const headers = { 'Idempotency-Key': chave };
    return this.gravando(this.http.post(URL, pedido, { headers }));
  }

  editar(id: number, pedido: PedidoDeLancamento): Observable<unknown> {
    return this.gravando(this.http.put(`${URL}/${id}`, pedido));
  }

  /** Sem chave: repetir o mesmo valor real não cria outro ajuste. */
  ajustar(pedido: PedidoDeAjuste): Observable<RespostaDoAjuste> {
    return this.gravando(this.http.post<RespostaDoAjuste>('/api/financas/ajustes', pedido));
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

  /** Pede para buscar os valores de novo. */
  atualizar(): void {
    this.versaoAtual.update((versao) => versao + 1);
  }

  private gravando<Resposta>(escrita: Observable<Resposta>): Observable<Resposta> {
    return escrita.pipe(
      tap({
        next: () => this.atualizar(),
        // O 404 e a chave já gravada dizem que a lista na tela está velha.
        error: (erro: HttpErrorResponse) => {
          const codigo = (erro.error as { codigo?: string } | null)?.codigo;
          if (erro.status === 404 || codigo === 'LANCAMENTO_JA_GRAVADO') {
            this.atualizar();
          }
        },
      }),
    );
  }
}
