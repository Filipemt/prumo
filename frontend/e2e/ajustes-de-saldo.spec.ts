import { Page, Route, expect, test } from '@playwright/test';
import type { Resumo } from '../src/app/areas/financas/dados/resumo';
import { RESUMO, lancamento } from '../src/app/areas/financas/dados/testes/resumo';
import { CELULAR, COMPUTADOR, ESTREITA, abrirFinancas, dialogo } from './api-de-lancamentos';

const MAXIMO = 999_999_999_999.99;

/** Saldo negativo e valores no teto da API. */
const EXTREMO: Resumo = {
  ...RESUMO,
  saldo: -MAXIMO,
  saldoInvestido: MAXIMO,
  ultimosLancamentos: [lancamento(7, 'AJUSTE_INVESTIDO', -MAXIMO, 0)],
};

interface Ajustes {
  corpos: unknown[];
}

/** A rota de ajuste simulada, respondida por `resposta`. */
async function abrir(
  page: Page,
  opcoes: Parameters<typeof abrirFinancas>[1],
  resposta: (rota: Route) => unknown = (rota) =>
    rota.fulfill({ status: 201, json: { lancamento: { id: 1 }, totais: {} } }),
) {
  const ajustes: Ajustes = { corpos: [] };
  const api = await abrirFinancas(page, opcoes);
  await page.route('**/api/financas/ajustes', (rota) => {
    ajustes.corpos.push(rota.request().postDataJSON());
    return resposta(rota);
  });
  return { api, ajustes };
}

const ajustarSaldo = (page: Page) =>
  page.getByRole('button', { name: 'Ajustar saldo', exact: true });
const ajustarInvestido = (page: Page) =>
  page.getByRole('button', { name: 'Ajustar saldo investido' });

/** Nada vaza da tela nem da própria caixa, e nada rola para o lado. */
async function esperarTudoCabendo(page: Page, seletor: string, largura: number): Promise<void> {
  await page.evaluate(() => document.fonts.ready);
  const estouros = await page.locator(seletor).evaluate((raiz) =>
    [
      // O painel de Finanças passa 4 px da moldura de propósito; a folha não pode passar.
      ...(raiz.matches('dialog') ? [raiz] : []),
      ...raiz.querySelectorAll('*:not(.so-leitor, .descricao, path, rect, circle)'),
    ]
      .filter((no) => {
        const caixa = no.getBoundingClientRect();
        const vaza = no.clientWidth > 0 && no.scrollWidth > no.clientWidth + 1;
        return caixa.width > 0 && (vaza || caixa.left < 0 || caixa.right > window.innerWidth);
      })
      .map((no) => `${no.tagName}.${no.getAttribute('class')}`),
  );
  expect(estouros).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(largura);
}

for (const tela of [ESTREITA, CELULAR, COMPUTADOR]) {
  test(`CA2: em ${tela.width} px, ajustar o saldo para negativo grava e busca os valores`, async ({
    page,
  }) => {
    const { api, ajustes } = await abrir(page, { tela });
    const alvo = (await ajustarSaldo(page).boundingBox())!;
    expect(alvo.height).toBeGreaterThanOrEqual(44);
    await ajustarSaldo(page).click();
    await expect(dialogo(page).getByLabel('Valor real')).toBeFocused();
    await page.keyboard.type('-1.234,56');
    api.resumo = { ...RESUMO, saldo: -1234.56 };

    await page.keyboard.press('Enter');

    await expect(dialogo(page)).toHaveCount(0);
    expect(ajustes.corpos).toEqual([{ tipo: 'AJUSTE_SALDO', valorReal: -1234.56 }]);
    await expect(page.locator('app-resumo-do-mes')).toContainText('1.234,56');
    await expect(ajustarSaldo(page)).toBeFocused();
  });

  test(`CA4: em ${tela.width} px, o investido negativo dá erro no campo`, async ({ page }) => {
    const { ajustes } = await abrir(page, { tela });
    expect((await ajustarInvestido(page).boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await ajustarInvestido(page).click();
    await dialogo(page).getByLabel('Valor real').fill('-1');

    await dialogo(page).getByRole('button', { name: 'Salvar' }).click();

    await expect(dialogo(page).getByLabel('Valor real')).toHaveAccessibleDescription(
      'O saldo investido não pode ser negativo.',
    );
    expect(ajustes.corpos).toEqual([]);
  });

  for (const tema of ['light', 'dark'] as const) {
    test(`CA9: em ${tela.width} px, no tema ${tema}, valores altos cabem na tela e nas folhas`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme: tema });
      await abrir(page, { tela, resumo: EXTREMO }, (rota) =>
        rota.fulfill({ json: { lancamento: null, totais: {} } }),
      );
      await esperarTudoCabendo(page, 'app-financas', tela.width);

      await ajustarSaldo(page).click();
      await esperarTudoCabendo(page, 'dialog', tela.width);
      await dialogo(page).getByLabel('Valor real').fill('-999.999.999.999,99');
      await dialogo(page).getByRole('button', { name: 'Salvar' }).click();
      await expect(dialogo(page).getByRole('heading')).toHaveText('Nada a ajustar');
      await esperarTudoCabendo(page, 'dialog', tela.width);
      await dialogo(page).getByRole('button', { name: 'Fechar' }).click();

      await page.getByRole('button', { name: /Ajuste do saldo investido/ }).click();
      await esperarTudoCabendo(page, 'dialog', tela.width);
      await dialogo(page).getByRole('button', { name: 'Excluir lançamento' }).click();
      await esperarTudoCabendo(page, 'dialog', tela.width);
    });
  }
}

/** De 900 a 1360 px há três painéis lado a lado: o cabeçalho do investido é o mais apertado. */
for (const largura of [900, 1100, 1200, 1280]) {
  test(`CA9: em ${largura} px, os cabeçalhos com "Ajustar" cabem`, async ({ page }) => {
    await abrir(page, { tela: { width: largura, height: 800 }, resumo: EXTREMO });

    await esperarTudoCabendo(page, 'app-financas', largura);
    await expect(ajustarInvestido(page)).toBeInViewport();
    // Nada do cabeçalho passa da borda interna do próprio painel.
    for (const botao of [ajustarSaldo(page), ajustarInvestido(page)]) {
      const sobra = await botao.evaluate((no) => {
        const painel = no.closest('section')!;
        const respiro = parseFloat(getComputedStyle(painel).paddingRight);
        return painel.getBoundingClientRect().right - respiro - no.getBoundingClientRect().right;
      });
      expect(sobra).toBeGreaterThanOrEqual(-1);
    }
  });
}

test('CA7: a exclusão recusada mostra a mensagem da API e a linha fica', async ({ page }) => {
  const mensagem = 'O saldo investido ficaria negativo em 05/12/2026.';
  await abrirFinancas(page, {
    resumo: { ...RESUMO, ultimosLancamentos: [lancamento(7, 'AJUSTE_INVESTIDO', 30, 0)] },
    escrita: (rota) =>
      rota.fulfill({
        status: 409,
        contentType: 'application/problem+json',
        body: JSON.stringify({ detail: mensagem }),
      }),
  });
  await page.getByRole('button', { name: /Ajuste do saldo investido/ }).click();
  await dialogo(page).getByRole('button', { name: 'Excluir lançamento' }).click();

  await dialogo(page).getByRole('button', { name: 'Excluir', exact: true }).click();

  await expect(dialogo(page).getByRole('alert')).toHaveText(mensagem);
  await dialogo(page).getByRole('button', { name: 'Voltar' }).click();
  await page.keyboard.press('Escape');
  await expect(page.locator('li[appLinhaDeLancamento]')).toHaveCount(1);
});

test('CA5: voltar do navegador com a folha do ajuste aberta a fecha, sem valor de outro mês', async ({
  page,
}) => {
  await abrir(page, { tela: CELULAR });
  await page.getByRole('button', { name: 'Mês anterior' }).click();
  await expect(page).toHaveURL(/mes=2026-11/);
  await page.getByRole('button', { name: 'Próximo mês' }).click();
  await ajustarSaldo(page).click();
  await expect(dialogo(page)).toBeVisible();

  await page.goBack();

  await expect(page).toHaveURL(/mes=2026-11/);
  await expect(dialogo(page)).toHaveCount(0);
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
});
