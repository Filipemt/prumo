import { Observable, defer, forkJoin, map, of, retry, throwError } from 'rxjs';
import { LancamentosApi, PaginaDeLancamentos } from './lancamentos-api';
import { Lancamento } from './resumo';

/** O maior que a API aceita. */
export const TAMANHO_DA_PAGINA = 100;

export interface TrechoDoMes {
  itens: Lancamento[];
  temMais: boolean;
}

class PaginasDesencontradas extends Error {}

/** Algo foi gravado entre uma resposta e outra: o total muda, ou um lançamento vem duas vezes. */
function juntar(paginas: PaginaDeLancamentos[]): TrechoDoMes {
  const itens = paginas.flatMap((pagina) => pagina.itens);
  const { totalItens, totalPaginas } = paginas[0];
  const fecham =
    paginas.every((pagina) => pagina.totalItens === totalItens) &&
    new Set(itens.map(({ id }) => id)).size === itens.length &&
    itens.length === Math.min(totalItens, paginas.length * TAMANHO_DA_PAGINA);
  if (!fecham) {
    throw new PaginasDesencontradas();
  }
  return { itens, temMais: totalPaginas > paginas.length };
}

/**
 * As primeiras `quantas` páginas do mês, pedidas juntas. A API pagina por número: um lançamento
 * criado, excluído ou movido entre um pedido e outro desloca as páginas seguintes. Por isso a
 * lista nunca é emendada: é relida desde a primeira, e de novo se as respostas não fecharem.
 */
export function lerPaginas(
  api: LancamentosApi,
  mes: string,
  quantas: number,
): Observable<TrechoDoMes> {
  return defer(() =>
    forkJoin(
      Array.from({ length: quantas }, (_, pagina) => api.pagina(mes, pagina, TAMANHO_DA_PAGINA)),
    ),
  ).pipe(
    map(juntar),
    // Só o desencontro é repetido; a falha de um pedido vai para a tela.
    retry({
      count: 2,
      delay: (erro) => (erro instanceof PaginasDesencontradas ? of(true) : throwError(() => erro)),
    }),
  );
}
