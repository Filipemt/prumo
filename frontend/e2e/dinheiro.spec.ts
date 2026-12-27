import { Page, expect, test } from '@playwright/test';
import type { Resumo } from '../src/app/areas/financas/dados/resumo';
import { RESUMO, URL_DO_RESUMO, gasto } from '../src/app/areas/financas/dados/testes/resumo';
import { simularSessao } from './sessao-simulada';

const CELULAR = { width: 390, height: 844 };
const COMPUTADOR = { width: 1360, height: 900 };
const MAXIMO = 999_999_999_999.99;

/** Valores no teto da API, saldo negativo e descrições no limite de 200 caracteres. */
const EXTREMO: Resumo = {
  ...RESUMO,
  saldo: -MAXIMO,
  hoje: {
    gasto: MAXIMO,
    quantidade: 100,
    gastos: [
      gasto(1, MAXIMO, 'x'.repeat(200)),
      gasto(2, MAXIMO, 'palavra '.repeat(25)),
      ...Array.from({ length: 98 }, (_, i) => gasto(i + 3, 1, `Item ${i + 3}`)),
    ],
  },
};

const painel = (page: Page) => page.getByRole('region', { name: 'Dinheiro' });

async function abrirHoje(page: Page, tela = CELULAR, resumo: Resumo | number = RESUMO) {
  await page.setViewportSize(tela);
  await simularSessao(page, true);
  await page.route(`**${URL_DO_RESUMO}`, (rota) =>
    typeof resumo === 'number' ? rota.fulfill({ status: resumo }) : rota.fulfill({ json: resumo }),
  );
  await page.goto('/');
}

for (const tela of [CELULAR, { width: 900, height: 900 }, COMPUTADOR]) {
  test(`em ${tela.width} px, valores e descrições no limite cabem no painel`, async ({ page }) => {
    await abrirHoje(page, tela, EXTREMO);
    await expect(painel(page).getByRole('listitem')).toHaveCount(100);

    const estouros = await painel(page).evaluate((secao) => {
      const limite = secao.getBoundingClientRect();
      return [...secao.querySelectorAll('p:not(.so-leitor), p span, strong, li span, a')].filter(
        (no) => {
          const caixa = no.getBoundingClientRect();
          // O texto também pode vazar de uma caixa que, ela mesma, cabe no painel.
          const vaza = no.clientWidth > 0 && no.scrollWidth > no.clientWidth + 1;
          return (
            caixa.width > 0 && (vaza || caixa.left < limite.left || caixa.right > limite.right)
          );
        },
      ).length;
    });

    expect(estouros).toBe(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(tela.width);
  });
}

for (const largura of [1100, 1150, 1200]) {
  test(`em ${largura} px, o saldo que cabe fica no tamanho do design`, async ({ page }) => {
    await abrirHoje(page, { width: largura, height: 900 });

    const numero = painel(page).locator('app-valor-em-dinheiro .numero');

    await expect(numero).toHaveCSS('font-size', '32px');
  });
}

for (const saldo of [MAXIMO, -MAXIMO, 800_000_000_000.08]) {
  test(`em 320 px, o saldo ${saldo} encolhe até caber numa linha`, async ({ page }) => {
    await abrirHoje(page, { width: 320, height: 700 }, { ...RESUMO, saldo });
    const linha = painel(page).locator('app-valor-em-dinheiro p');
    await page.evaluate(() => document.fonts.ready);

    const sobra = await linha.evaluate((p) => p.scrollWidth - p.clientWidth);

    expect(sobra).toBeLessThanOrEqual(0);
  });
}

test('o gasto fica na cor de gasto, que não é a do texto', async ({ page }) => {
  await abrirHoje(page);

  await expect(painel(page).getByText('− 20,00')).toHaveCSS('color', 'rgb(179, 38, 30)');
});

for (const tela of [CELULAR, COMPUTADOR]) {
  test(`em ${tela.width} px, "Ver finanças" tem 44 px de toque e leva a Finanças`, async ({
    page,
  }) => {
    await abrirHoje(page, tela);
    const link = painel(page).getByRole('link', { name: 'Ver finanças' });

    expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await link.click();

    await expect(page).toHaveURL(/\/financas$/);
  });
}

test('a falha real mostra "Tentar de novo" com 44 px, que carrega o painel', async ({ page }) => {
  await abrirHoje(page, CELULAR, 500);
  const repetir = painel(page).getByRole('button', { name: 'Tentar de novo' });
  await expect(repetir).toBeVisible();
  await expect(painel(page)).not.toContainText('R$');
  expect((await repetir.boundingBox())!.height).toBeGreaterThanOrEqual(44);
  await page.route(`**${URL_DO_RESUMO}`, (rota) => rota.fulfill({ json: RESUMO }));

  await repetir.focus();
  await page.keyboard.press('Enter');

  await expect(painel(page)).toContainText('R$ 38,90');
});

test('no computador, "Ver finanças" fica no pé do painel', async ({ page }) => {
  await abrirHoje(page, COMPUTADOR);
  const link = (await painel(page).getByRole('link').boundingBox())!;
  const caixa = (await painel(page).boundingBox())!;

  // Margem de 24 px, menos a folga de toque que o link ocupa abaixo do texto.
  expect(caixa.y + caixa.height - (link.y + link.height)).toBeCloseTo(12, 0);
});

test('na falha, o nome do painel é só para o leitor de tela', async ({ page }) => {
  await abrirHoje(page, CELULAR, 500);

  const contexto = painel(page).getByRole('alert').getByText('Dinheiro:');

  expect((await contexto.boundingBox())!.width).toBeLessThanOrEqual(1);
});

test('no computador, a falha fica no topo do painel, como no design', async ({ page }) => {
  await abrirHoje(page, COMPUTADOR, 500);
  const titulo = (await painel(page).getByRole('heading').boundingBox())!;

  const botao = (await painel(page).getByRole('button').boundingBox())!;

  // Cabeçalho, 16 px de respiro e o bloco de 74 px do "Erro compacto".
  expect(botao.y + botao.height - (titulo.y + titulo.height)).toBeLessThan(110);
});
