import { Locator, Page, expect, test } from '@playwright/test';
import { FICHAS, semana } from '../src/app/areas/treino/dados/testes/treino';
import type { Ficha } from '../src/app/areas/treino/dados/ficha';
import { CELULAR, COMPUTADOR, abrirTreino } from './api-de-treino';

const nomes = (page: Page) => page.locator('li[appLinhaDeExercicioDaFicha] .nome');
const alca = (page: Page, nome: string) =>
  page.getByRole('button', { name: new RegExp(`^Mover “${nome}”`) });

const meio = async (alvo: Locator) => {
  const caixa = (await alvo.boundingBox())!;
  return { x: caixa.x + caixa.width / 2, y: caixa.y + caixa.height / 2 };
};

const semRolagemLateral = (page: Page) =>
  expect
    .poll(() =>
      page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      ),
    )
    .toBe(0);

/**
 * O texto que passa do próprio painel ou da tela. A moldura corta a sobra lateral, então a
 * rolagem da página sozinha não a mostra: aqui se mede cada trecho de texto.
 */
const textoForaDoLugar = (page: Page) =>
  page.evaluate(() => {
    const fora: string[] = [];
    const textos = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let no = textos.nextNode(); no; no = textos.nextNode()) {
      const pai = no.parentElement!;
      if (!no.textContent!.trim() || pai.closest('.so-leitor, style, script')) {
        continue;
      }
      const moldura = pai.closest('dialog, [appPainel]')?.getBoundingClientRect();
      const esquerda = Math.max(0, moldura?.left ?? 0);
      const direita = Math.min(window.innerWidth, moldura?.right ?? window.innerWidth);
      const trecho = document.createRange();
      trecho.selectNodeContents(no);
      const sai = [...trecho.getClientRects()].some(
        (r) => r.width > 0 && (r.left < esquerda - 0.5 || r.right > direita + 0.5),
      );
      if (sai) {
        fora.push(no.textContent!.trim().slice(0, 40));
      }
    }
    return fora;
  });

const ORDEM_NOVA = ['Crucifixo', 'Mergulho no banco', 'Supino reto'];

for (const tela of [CELULAR, COMPUTADOR]) {
  test(`CA4: arrastar com o mouse em ${tela.width} px muda a ordem, que é salva`, async ({
    page,
  }) => {
    const estado = await abrirTreino(page, { tela, url: '/treino/fichas/1' });
    const de = await meio(alca(page, 'Supino reto'));
    const ate = await meio(alca(page, 'Mergulho no banco'));

    await page.mouse.move(de.x, de.y);
    await page.mouse.down();
    await page.mouse.move(de.x, ate.y + 10, { steps: 8 });
    await page.mouse.up();
    await expect(nomes(page)).toHaveText(ORDEM_NOVA);
    expect(estado.fichas[0].exercicios[0].nome).toBe('Supino reto');

    await page.getByRole('button', { name: 'Salvar' }).click();
    await expect(page).toHaveURL(/\/treino\/fichas$/);
    expect(estado.fichas[0].exercicios.map((e) => e.nome)).toEqual(ORDEM_NOVA);
  });
}

test.describe('no toque', () => {
  test.use({ hasTouch: true });

  test('CA4: arrastar com o dedo muda a ordem sem rolar a página', async ({ page }) => {
    await abrirTreino(page, { url: '/treino/fichas/1' });
    await expect(alca(page, 'Supino reto')).toBeVisible();
    await alca(page, 'Mergulho no banco').scrollIntoViewIfNeeded();
    const de = await meio(alca(page, 'Supino reto'));
    const ate = await meio(alca(page, 'Mergulho no banco'));
    const rolagem = await page.evaluate(() => window.scrollY);
    const cdp = await page.context().newCDPSession(page);
    const tocar = (type: 'touchStart' | 'touchMove' | 'touchEnd', y?: number) =>
      cdp.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: y === undefined ? [] : [{ x: de.x, y }],
      });

    await tocar('touchStart', de.y);
    for (let passo = 1; passo <= 8; passo++) {
      await tocar('touchMove', de.y + ((ate.y + 10 - de.y) * passo) / 8);
    }
    await tocar('touchEnd');

    await expect(nomes(page)).toHaveText(ORDEM_NOVA);
    expect(await page.evaluate(() => window.scrollY)).toBe(rolagem);
  });
});

test('CA2 e CA5: escolher o dia e escolher uma sugestão com o mouse', async ({ page }) => {
  await abrirTreino(page);
  await page.getByRole('button', { name: /Terça/ }).click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: /Treino B/ })
    .click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByRole('button', { name: /Terça/ })).toContainText('Treino B');

  await page.getByRole('link', { name: /Treino A.*exercícios/ }).click();
  await page.getByRole('button', { name: 'Adicionar exercício' }).click();
  const campo = page.getByRole('combobox', { name: 'Exercício' });
  await expect(campo).toBeFocused();
  await campo.pressSequentially('Supino');
  await page.getByRole('option', { name: 'Supino inclinado com halteres' }).click();
  await expect(campo).toHaveValue('Supino inclinado com halteres');
  await expect(page.getByRole('listbox')).toHaveCount(0);
});

const LONGA = 'Treino de superiores com ênfase em peitoral e tríceps para as semanas pesadas';
const FICHAS_LONGAS: Ficha[] = [
  {
    ...FICHAS[0],
    nome: LONGA,
    descricao: 'Peitoral,tríceps,ombroanterior,antebraçoedeltoideposterior'.repeat(2),
    exercicios: FICHAS[0].exercicios.map((e, i) => ({
      ...e,
      // O último é uma palavra só, sem onde quebrar.
      nome:
        i === 2
          ? 'B'.repeat(200)
          : `${e.nome} inclinado com halteres na máquina Smith, pegada fechada e isometria`,
    })),
  },
  { ...FICHAS[1], nome: 'A'.repeat(200) },
];

for (const largura of [320, 390, 900, 1100, 1360]) {
  for (const tema of ['light', 'dark'] as const) {
    test(`CA8: textos longos em ${largura} px no tema ${tema} não saem da tela`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme: tema });
      await abrirTreino(page, {
        tela: { width: largura, height: 844 },
        fichas: FICHAS_LONGAS,
        semana: semana({
          SEGUNDA: 1,
          TERCA: 2,
          QUARTA: 1,
          QUINTA: 1,
          SEXTA: 1,
          SABADO: 1,
          DOMINGO: 1,
        }),
      });
      await expect(page.locator('app-item-de-ficha')).toHaveCount(2);
      await semRolagemLateral(page);
      expect(await textoForaDoLugar(page)).toEqual([]);

      await page.getByRole('button', { name: /Sábado/ }).click();
      await expect(page.getByRole('dialog')).toBeVisible();
      await semRolagemLateral(page);
      expect(await textoForaDoLugar(page)).toEqual([]);
      await page.keyboard.press('Escape');

      await page.goto('/treino/fichas/1');
      await page.getByRole('button', { name: /^Editar “Supino/ }).click();
      await expect(page.getByRole('combobox')).toBeVisible();
      await semRolagemLateral(page);
      expect(await textoForaDoLugar(page)).toEqual([]);
      // Os campos da linha aberta ficam inteiros dentro dela.
      const linha = (await page.locator('li.aberta').boundingBox())!;
      for (const campo of await page.locator('li.aberta input, li.aberta .remover').all()) {
        const caixa = (await campo.boundingBox())!;
        expect(caixa.x).toBeGreaterThanOrEqual(linha.x);
        expect(caixa.x + caixa.width).toBeLessThanOrEqual(linha.x + linha.width);
      }
    });
  }
}

test('CA5: no celular, a lista de sugestões não fica atrás da barra inferior', async ({ page }) => {
  await abrirTreino(page, { url: '/treino/fichas/1' });
  await page.getByRole('button', { name: 'Editar “Crucifixo”' }).click();
  const campo = page.getByRole('combobox', { name: 'Exercício' });
  await campo.fill('');
  await campo.pressSequentially('Supino');

  const barra = (await page.locator('app-barra-inferior').boundingBox())!;
  await expect
    .poll(async () => {
      const lista = (await page.locator('app-sugestoes-de-exercicio').boundingBox())!;
      return lista.y + lista.height <= barra.y;
    })
    .toBe(true);
});

test('no computador, "Cancelar" e "Salvar" ficam a 24 px, como no board', async ({ page }) => {
  await abrirTreino(page, { tela: COMPUTADOR, url: '/treino/fichas/1' });

  const cancelar = (await page.getByRole('link', { name: 'Cancelar' }).boundingBox())!;
  const salvar = (await page.getByRole('button', { name: 'Salvar' }).boundingBox())!;

  expect(salvar.x - (cancelar.x + cancelar.width)).toBeCloseTo(24, 0);
});
