import { Page, expect, test } from '@playwright/test';
import { RESUMO, URL_DO_RESUMO } from '../src/app/areas/financas/dados/testes/resumo';
import { abrirComMes, linhas, muitos, verTodos } from './api-da-lista';

const DEPOIS_DA_VIRADA = new Date('2027-01-01T09:00:00-03:00');
const dezembro = /\/financas\/lancamentos\?mes=2026-12$/;

/** O resumo como o da API: diz o mês pedido, ou o atual, que o teste pode virar. */
async function abrirNoMes(page: Page) {
  const relogio = { mesAtual: '2026-12' };
  await abrirComMes(page, muitos(3));
  await page.route(`**${URL_DO_RESUMO}*`, (rota) => {
    const mes = new URL(rota.request().url()).searchParams.get('mes') ?? relogio.mesAtual;
    return rota.fulfill({ json: { ...RESUMO, mes, mesAtual: relogio.mesAtual } });
  });
  const virar = async () => {
    relogio.mesAtual = '2027-01';
    await page.clock.setFixedTime(DEPOIS_DA_VIRADA);
  };
  return virar;
}

const titulo = (page: Page) => page.getByRole('heading', { level: 1 });

test('o mês vira com Finanças aberta: "Ver todos" abre o mês que está na tela', async ({
  page,
}) => {
  const virar = await abrirNoMes(page);
  await virar();

  await verTodos(page).click();

  await expect(page).toHaveURL(dezembro);
  await expect(titulo(page)).toHaveText('Dezembro 2026');
  await expect(linhas(page)).toHaveCount(3);
});

for (const [como, voltar] of [
  ['o link', (page: Page) => page.getByRole('link', { name: 'Voltar a Finanças' }).click()],
  ['o navegador', (page: Page) => page.goBack()],
] as const) {
  test(`o mês vira com a lista aberta: voltar com ${como} mantém o mês`, async ({ page }) => {
    const virar = await abrirNoMes(page);
    await verTodos(page).click();
    await expect(linhas(page)).toHaveCount(3);
    await virar();

    await voltar(page);

    await expect(page.locator('app-resumo-do-mes')).toBeVisible();
    await expect(titulo(page)).toHaveText('Dezembro 2026');
  });
}

for (const [aparelho, instante] of [
  ['atrasado', new Date('2026-11-15T12:00:00-03:00')],
  ['adiantado', DEPOIS_DA_VIRADA],
] as const) {
  test(`aparelho um mês ${aparelho}: Finanças e a lista mostram o mesmo mês`, async ({ page }) => {
    await abrirNoMes(page);
    await page.clock.setFixedTime(instante);
    await page.reload();
    await expect(titulo(page)).toHaveText('Dezembro 2026');

    await verTodos(page).click();
    await expect(titulo(page)).toHaveText('Dezembro 2026');
    await expect(linhas(page)).toHaveCount(3);

    await page.goto('/financas/lancamentos');
    await expect(page).toHaveURL(dezembro);
    await expect(linhas(page)).toHaveCount(3);
  });
}
