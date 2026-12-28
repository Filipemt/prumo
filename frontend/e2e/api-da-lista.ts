import { Locator, Page, Route, expect } from '@playwright/test';
import type { Lancamento } from '../src/app/areas/financas/dados/resumo';
import { gasto } from '../src/app/areas/financas/dados/testes/resumo';
import { CELULAR, abrirFinancas } from './api-de-lancamentos';

/** `quantos` gastos de dezembro, do mais recente para o mais antigo. */
export function muitos(quantos: number): Lancamento[] {
  return Array.from({ length: quantos }, (_, n) => ({
    ...gasto(quantos - n, 10, `Compra ${n + 1}`),
    data: `2026-12-${String(23 - Math.floor((n * 23) / quantos)).padStart(2, '0')}`,
  }));
}

interface Opcoes {
  tela?: { width: number; height: number };
  /** Antes da resposta de cada leitura; devolve `true` se já respondeu (ou vai segurar). */
  leitura?: (rota: Route, pagina: number) => boolean;
}

/**
 * Finanças aberta, com a listagem, a edição e a exclusão simuladas sobre `estado.todos`, que o
 * teste pode mudar para imitar outra aba.
 */
export async function abrirComMes(page: Page, todos: Lancamento[], opcoes: Opcoes = {}) {
  const { tela = CELULAR, leitura } = opcoes;
  const estado = { todos, leituras: [] as string[] };
  await abrirFinancas(page, { tela });
  await page.route('**/api/financas/lancamentos**', (rota) => {
    const pedido = rota.request();
    const url = new URL(pedido.url());
    const id = Number(url.pathname.split('/').at(-1));
    if (pedido.method() === 'DELETE') {
      estado.todos = estado.todos.filter((item) => item.id !== id);
      return rota.fulfill({ json: {} });
    }
    if (pedido.method() === 'PUT') {
      const { descricao, data } = pedido.postDataJSON() as { descricao: string; data: string };
      estado.todos = estado.todos
        .map((item) => (item.id === id ? { ...item, descricao, data } : item))
        .sort((a, b) => b.data.localeCompare(a.data) || b.id - a.id);
      return rota.fulfill({ json: {} });
    }
    const mes = url.searchParams.get('mes')!;
    const pagina = Number(url.searchParams.get('pagina'));
    const tamanho = Number(url.searchParams.get('tamanho'));
    estado.leituras.push(`${mes}:${pagina}`);
    if (leitura?.(rota, pagina)) {
      return;
    }
    const doMes = estado.todos.filter((item) => item.data.startsWith(mes));
    return rota.fulfill({
      json: {
        itens: doMes.slice(pagina * tamanho, (pagina + 1) * tamanho),
        pagina,
        tamanho,
        totalItens: doMes.length,
        totalPaginas: Math.ceil(doMes.length / tamanho),
      },
    });
  });
  return estado;
}

export const verTodos = (page: Page) => page.getByRole('link', { name: 'Ver todos' });
export const linhas = (page: Page) =>
  page.locator('app-lancamentos-do-mes li[appLinhaDeLancamento]');
export const carregarMais = (page: Page) => page.getByRole('button', { name: 'Carregar mais' });

/** Visível inteiro na janela e sem nada por cima. */
export async function esperarAVista(alvo: Locator): Promise<void> {
  await expect(alvo).toBeInViewport({ ratio: 1 });
  await expect
    .poll(() =>
      alvo.evaluate((no) => {
        const { left, right, top, bottom } = no.getBoundingClientRect();
        return [top + 3, (top + bottom) / 2, bottom - 3].every((y) =>
          no.contains(document.elementFromPoint((left + right) / 2, y)),
        );
      }),
    )
    .toBe(true);
}
