import { Page, Request, Route } from '@playwright/test';
import type { Lancamento, Resumo } from '../src/app/areas/financas/dados/resumo';
import { RESUMO, URL_DO_RESUMO } from '../src/app/areas/financas/dados/testes/resumo';
import { simularSessao } from './sessao-simulada';

export const CELULAR = { width: 390, height: 844 };
export const COMPUTADOR = { width: 1360, height: 900 };
export const ESTREITA = { width: 320, height: 640 };

/** Quinta, 23/12/2026, 22h30 em São Paulo; no aparelho, em Tóquio, já é dia 24. */
export const AGORA = new Date('2026-12-23T22:30:00-03:00');

export const CATEGORIAS = [
  { id: 1, nome: 'Mercado' },
  { id: 2, nome: 'Transporte' },
];

interface Opcoes {
  tela?: { width: number; height: number };
  resumo?: Resumo;
  /** Responde às escritas; sem ela, 201/200 com corpo vazio. `undefined` deixa pendente. */
  escrita?: (rota: Route, pedido: Request) => unknown;
}

/** A API simulada no navegador. Devolve as escritas recebidas e quantas vezes o resumo saiu. */
export async function abrirFinancas(page: Page, opcoes: Opcoes = {}) {
  const { tela = CELULAR, resumo = RESUMO, escrita } = opcoes;
  const estado = { resumo, escritas: [] as Request[], consultas: 0 };
  await page.setViewportSize(tela);
  await page.clock.setFixedTime(AGORA);
  await simularSessao(page, true);
  const porta = process.env['PRUMO_E2E_PORT'] ?? '4200';
  await page
    .context()
    .addCookies([
      { name: 'XSRF-TOKEN', value: 'token-de-teste', url: `http://localhost:${porta}` },
    ]);
  await page.route(`**${URL_DO_RESUMO}*`, (rota) => {
    estado.consultas++;
    return rota.fulfill({ json: estado.resumo });
  });
  await page.route('**/api/financas/categorias', (rota) => rota.fulfill({ json: CATEGORIAS }));
  await page.route('**/api/financas/lancamentos**', (rota) => {
    const pedido = rota.request();
    estado.escritas.push(pedido);
    return escrita ? escrita(rota, pedido) : rota.fulfill({ json: {} });
  });
  await page.goto('/financas');
  await page.locator('app-resumo-do-mes').waitFor();
  return estado;
}

export const comLancamentos = (ultimosLancamentos: Lancamento[]): Resumo => ({
  ...RESUMO,
  ultimosLancamentos,
});

export const dialogo = (page: Page) => page.getByRole('dialog');

/** O "+" no celular; o "Lançar" do cabeçalho no computador. */
export const gatilho = (page: Page) =>
  (page.viewportSize()!.width < 900
    ? page.getByRole('button', { name: 'Adicionar' })
    : page.getByRole('button', { name: 'Lançar' })
  ).first();

export async function preencherGasto(page: Page, valor = '12,30'): Promise<void> {
  await dialogo(page).getByLabel('Valor').fill(valor);
  await dialogo(page).getByLabel('Categoria').selectOption({ label: 'Mercado' });
}
