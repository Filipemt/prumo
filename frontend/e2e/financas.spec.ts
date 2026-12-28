import { Page, expect, test } from '@playwright/test';
import type { Resumo } from '../src/app/areas/financas/dados/resumo';
import {
  MES_PASSADO,
  MES_SEM_LANCAMENTOS,
  RESUMO,
  URL_DO_RESUMO,
  gasto,
  lancamento,
} from '../src/app/areas/financas/dados/testes/resumo';
import { simularSessao } from './sessao-simulada';

const CELULAR = { width: 390, height: 844 };
const COMPUTADOR = { width: 1360, height: 900 };
const MAXIMO = 999_999_999_999.99;
const NOME_LONGO = 'Manutenção do carro, IPVA e documentação do veículo';

/** Saldo negativo, valores no teto da API e textos no limite. */
const EXTREMO: Resumo = {
  ...RESUMO,
  saldo: -MAXIMO,
  saldoInvestido: MAXIMO,
  investidoNoMes: -MAXIMO,
  gastoDoMes: MAXIMO,
  hoje: { gasto: MAXIMO, quantidade: 1, gastos: [] },
  categorias: [NOME_LONGO, 'x'.repeat(60)].map((nome, i) => ({
    categoria: { id: i, nome },
    total: MAXIMO,
    percentual: 100,
    percentualDaMaior: 100,
  })),
  ultimosLancamentos: [
    gasto(1, MAXIMO, 'palavra '.repeat(25), NOME_LONGO),
    lancamento(2, 'AJUSTE_INVESTIDO', -MAXIMO, 0),
    lancamento(3, 'RECEITA', MAXIMO, MAXIMO, 'x'.repeat(200)),
  ],
};

const tela = (page: Page) => page.locator('app-financas');
const botao = (page: Page, nome: string) => page.getByRole('button', { name: nome });

/** Responde a cada mês pelo parâmetro `mes`; um número é o status de uma falha. */
async function abrir(page: Page, tamanho = CELULAR, atual: Resumo | number = RESUMO) {
  await page.setViewportSize(tamanho);
  await simularSessao(page, true);
  await page.route(`**${URL_DO_RESUMO}*`, (rota) => {
    const mes = new URL(rota.request().url()).searchParams.get('mes');
    if (typeof atual === 'number') {
      return rota.fulfill({ status: atual });
    }
    return rota.fulfill({ json: mes ? { ...MES_PASSADO, mes } : atual });
  });
  await page.goto('/financas');
}

for (const tamanho of [
  { width: 320, height: 700 },
  CELULAR,
  { width: 1100, height: 900 },
  COMPUTADOR,
]) {
  test(`CA9: em ${tamanho.width} px, textos e valores no limite não saem da tela`, async ({
    page,
  }) => {
    await abrir(page, tamanho, EXTREMO);
    await expect(tela(page).getByRole('listitem')).toHaveCount(5);
    await page.evaluate(() => document.fonts.ready);

    const estouros = await tela(page).evaluate((raiz) =>
      [...raiz.querySelectorAll('*:not(.so-leitor, .descricao)')]
        .filter((no) => {
          const caixa = no.getBoundingClientRect();
          const vaza = no.clientWidth > 0 && no.scrollWidth > no.clientWidth + 1;
          return caixa.width > 0 && (vaza || caixa.left < 0 || caixa.right > window.innerWidth);
        })
        .map((no) => `${no.tagName}.${no.className}`),
    );

    expect(estouros).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(tamanho.width);
  });
}

for (const largura of [320, 390, 900, 1100, 1200, 1280, 1360]) {
  test(`em ${largura} px, um valor alto não espreme a descrição`, async ({ page }) => {
    await abrir(page, { width: largura, height: 900 }, EXTREMO);
    await expect(tela(page).locator('.descricao')).toHaveCount(3);

    for (const descricao of await tela(page).locator('.descricao').all()) {
      expect((await descricao.boundingBox())!.width).toBeGreaterThanOrEqual(150);
    }
  });
}

test('em 320 px, um valor alto desce e deixa o nome do ajuste inteiro', async ({ page }) => {
  await abrir(page, { width: 320, height: 700 }, EXTREMO);

  const nome = tela(page).getByText('Ajuste do saldo investido');

  await expect(nome).toBeVisible();
  expect(await nome.evaluate((no) => no.scrollHeight - no.clientHeight)).toBeLessThanOrEqual(0);
});

test('a descrição longa para na segunda linha, como no "Texto longo"', async ({ page }) => {
  await abrir(page, CELULAR, EXTREMO);

  const descricao = tela(page).locator('.descricao').first();

  expect((await descricao.boundingBox())!.height).toBeLessThan(40);
});

for (const largura of [390, 900, 1100, 1360]) {
  test(`CA8: em ${largura} px, o vazio tem as mesmas bordas dos painéis de cima`, async ({
    page,
  }) => {
    await abrir(page, { width: largura, height: 900 }, MES_SEM_LANCAMENTOS);
    const bordas = async (seletor: string) => {
      const caixa = (await tela(page).locator(seletor).boundingBox())!;
      return [caixa.x, caixa.x + caixa.width];
    };
    await expect(tela(page).locator('app-estado-vazio')).toBeVisible();

    expect(await bordas('app-estado-vazio')).toEqual(await bordas('app-resumo-do-mes'));
  });
}

for (const [tema, gastoCor, receitaCor, textoCor] of [
  ['light', 'rgb(179, 38, 30)', 'rgb(29, 122, 70)', 'rgb(11, 11, 11)'],
  ['dark', 'rgb(255, 138, 122)', 'rgb(111, 207, 151)', 'rgb(242, 240, 235)'],
] as const) {
  test(`CA5: no tema ${tema}, gasto, receita e os demais têm a cor do design`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: tema });
    await abrir(page);
    const valor = (texto: string) => tela(page).getByText(texto, { exact: true });

    await expect(valor('− 18,90')).toHaveCSS('color', gastoCor);
    await expect(valor('+ 6.200,00')).toHaveCSS('color', receitaCor);
    await expect(valor('− 500,00')).toHaveCSS('color', textoCor);
  });
}

for (const tamanho of [CELULAR, COMPUTADOR]) {
  test(`CA4: em ${tamanho.width} px, a maior barra é inteira e as outras, proporcionais`, async ({
    page,
  }) => {
    await abrir(page, tamanho);
    await expect(tela(page).locator('.preenchimento')).toHaveCount(3);

    const partes = await tela(page)
      .locator('.preenchimento')
      .evaluateAll((barras) =>
        barras.map((b) =>
          Math.round((100 * b.getBoundingClientRect().width) / b.parentElement!.clientWidth),
        ),
      );

    expect(partes).toEqual([100, 68, 18]);
  });
}

for (const [tamanho, saldo, investido] of [
  [CELULAR, '36px', '22px'],
  [COMPUTADOR, '32px', '32px'],
] as const) {
  test(`em ${tamanho.width} px, os valores têm o tamanho do board`, async ({ page }) => {
    await abrir(page, tamanho);

    const numeros = tela(page).locator('app-valor-em-dinheiro .numero');

    await expect(numeros.nth(0)).toHaveCSS('font-size', saldo);
    await expect(numeros.nth(1)).toHaveCSS('font-size', investido);
  });
}

for (const tamanho of [{ width: 320, height: 700 }, CELULAR]) {
  test(`em ${tamanho.width} px, a troca de mês tem 44 px e não fica sob a conta`, async ({
    page,
  }) => {
    await abrir(page, tamanho);
    const conta = (await botao(page, 'Conta').boundingBox())!;

    for (const nome of ['Mês anterior', 'Próximo mês']) {
      const caixa = (await botao(page, nome).boundingBox())!;
      expect(caixa.width).toBeGreaterThanOrEqual(44);
      expect(caixa.height).toBeGreaterThanOrEqual(44);
      expect(caixa.y).toBeGreaterThanOrEqual(conta.y + conta.height);
    }
  });
}

/** O primeiro mês responde; os seguintes ficam pendentes, para agir antes da resposta. */
async function abrirSemResponderOutrosMeses(page: Page) {
  await page.setViewportSize(CELULAR);
  await simularSessao(page, true);
  await page.route(`**${URL_DO_RESUMO}*`, (rota) =>
    new URL(rota.request().url()).searchParams.has('mes')
      ? undefined
      : rota.fulfill({ json: RESUMO }),
  );
  await page.goto('/financas');
}

test('CA2: dois cliques seguidos não passam do primeiro mês nem do atual', async ({ page }) => {
  await abrirSemResponderOutrosMeses(page);
  const titulo = page.getByRole('heading', { level: 1 });
  await expect(titulo).toHaveText('Dezembro 2026');

  await botao(page, 'Mês anterior').click();
  await expect(titulo).toHaveText('Novembro 2026');
  await botao(page, 'Mês anterior').dblclick();

  await expect(titulo).toHaveText('Outubro 2026');
  await expect(page).toHaveURL(/mes=2026-10$/);

  await botao(page, 'Próximo mês').click();
  await expect(titulo).toHaveText('Novembro 2026');
  await botao(page, 'Próximo mês').dblclick();

  await expect(titulo).toHaveText('Dezembro 2026');
  await expect(page).toHaveURL(/\/financas$/);
});

test('CA2: dois cliques seguidos entre meses válidos andam dois meses', async ({ page }) => {
  await abrirSemResponderOutrosMeses(page);
  const titulo = page.getByRole('heading', { level: 1 });
  await expect(titulo).toHaveText('Dezembro 2026');

  await botao(page, 'Mês anterior').dblclick();

  await expect(titulo).toHaveText('Outubro 2026');
});

test('CA2: pelo teclado, o foco fica no botão até o limite; voltar e recarregar valem', async ({
  page,
}) => {
  await abrir(page);
  const anterior = botao(page, 'Mês anterior');
  const titulo = page.getByRole('heading', { level: 1 });
  await expect(titulo).toHaveText('Dezembro 2026');

  await anterior.focus();
  await page.keyboard.press('Enter');
  await expect(titulo).toHaveText('Novembro 2026');
  await page.keyboard.press('Enter');
  await expect(titulo).toHaveText('Outubro 2026');

  await expect(anterior).toHaveAttribute('aria-disabled', 'true');
  await expect(anterior).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/mes=2026-10$/);

  await page.reload();
  await expect(titulo).toHaveText('Outubro 2026');
  await page.goBack();
  await expect(titulo).toHaveText('Novembro 2026');
});

test('CA7: enquanto a resposta não chega, há esqueleto e nenhum valor', async ({ page }) => {
  await simularSessao(page, true);
  await page.route(`**${URL_DO_RESUMO}*`, () => undefined);

  await page.goto('/financas');

  await expect(tela(page).locator('app-esqueleto').first()).toBeVisible();
  await expect(tela(page)).not.toContainText('R$');
});

test('CA7: a falha real mostra "Tentar de novo", que carrega a tela', async ({ page }) => {
  await abrir(page, CELULAR, 500);
  const repetir = botao(page, 'Tentar de novo');
  await expect(repetir).toBeVisible();
  await expect(tela(page)).not.toContainText('R$');
  await page.route(`**${URL_DO_RESUMO}*`, (rota) => rota.fulfill({ json: RESUMO }));

  await repetir.focus();
  await page.keyboard.press('Enter');

  await expect(tela(page)).toContainText('R$ 38,90');
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
});
