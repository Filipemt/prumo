import { Page, expect, test } from '@playwright/test';
import { FICHA_DE_HOJE } from '../src/app/areas/treino/dados/testes/sessao';
import { abrirTreinoDoDia } from './api-do-treino-do-dia';
import { CELULAR, COMPUTADOR } from './api-de-treino';

const titulo = (page: Page) => page.getByRole('heading', { level: 1 });
const carga = (page: Page, nome: string) => page.getByLabel(`Carga de ${nome}, em kg`);
const marca = (page: Page, nome: string) => page.getByRole('checkbox', { name: `${nome}: feito` });
const folha = (page: Page) => page.locator('dialog');

/** Quantos pixels a página passa da largura da tela, e os textos que saem do próprio painel. */
const foraDoLugar = (page: Page) =>
  page.evaluate(() => {
    const raiz = document.documentElement;
    const fora: string[] = [];
    const textos = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let no = textos.nextNode(); no; no = textos.nextNode()) {
      const pai = no.parentElement!;
      if (!no.textContent!.trim() || pai.closest('.so-leitor, style, script')) {
        continue;
      }
      const moldura = pai.closest('dialog, [appPainel]')?.getBoundingClientRect();
      const trecho = document.createRange();
      trecho.selectNodeContents(no);
      const sai = [...trecho.getClientRects()].some(
        (r) =>
          r.width > 0 &&
          (r.left < Math.max(0, moldura?.left ?? 0) - 0.5 ||
            r.right > Math.min(window.innerWidth, moldura?.right ?? window.innerWidth) + 0.5),
      );
      if (sai) {
        fora.push(no.textContent!.trim().slice(0, 40));
      }
    }
    return { sobra: raiz.scrollWidth - raiz.clientWidth, fora };
  });

for (const tela of [CELULAR, COMPUTADOR]) {
  test(`CA3 a CA6: do início ao resumo em ${tela.width} px`, async ({ page }) => {
    await abrirTreinoDoDia(page, { tela });
    await expect(titulo(page)).toHaveText('Treino A');
    await page.getByRole('button', { name: 'Iniciar treino' }).click();
    await expect(page.getByText('00:24:37')).toBeVisible();
    await expect(titulo(page)).toBeFocused();

    await carga(page, 'Supino reto').fill('82,5');
    await carga(page, 'Supino reto').press('Enter');
    await marca(page, 'Supino reto').check();
    await expect(page.getByText('1 de 3 feitos')).toBeVisible();

    await page.getByRole('button', { name: 'Descartar treino' }).click();
    await expect(folha(page).getByRole('button', { name: 'Voltar' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('button', { name: 'Descartar treino' })).toBeFocused();

    await page.getByRole('button', { name: 'Concluir treino' }).click();
    await expect(page.getByText('48 min')).toBeVisible();
    await expect(page.getByText('82,5 kg · +2,5 kg')).toBeVisible();
  });
}

test('CA4: recarregar a página continua o treino', async ({ page }) => {
  await abrirTreinoDoDia(page);
  await page.getByRole('button', { name: 'Iniciar treino' }).click();
  await marca(page, 'Crucifixo').check();
  await page.reload();

  await expect(marca(page, 'Crucifixo')).toBeChecked();
});

test('CA9: sem conexão a marcação e a carga ficam, inclusive indo e voltando', async ({ page }) => {
  const estado = await abrirTreinoDoDia(page);
  await page.getByRole('button', { name: 'Iniciar treino' }).click();
  await expect(carga(page, 'Supino reto')).toBeVisible();
  estado.fora = true;
  await carga(page, 'Supino reto').fill('90');
  await marca(page, 'Supino reto').check();
  await expect(page.getByText('Não foi possível salvar')).toBeVisible();

  await page.getByRole('link', { name: 'Hoje' }).click();
  await page.getByRole('link', { name: 'Treino' }).click();
  await expect(carga(page, 'Supino reto')).toHaveValue('90');
  await expect(marca(page, 'Supino reto')).toBeChecked();

  estado.fora = false;
  await page.getByRole('button', { name: 'Tentar de novo' }).click();
  await expect(page.getByText('Não foi possível salvar')).toBeHidden();
  expect(estado.hoje.treinos[0].exercicios[0]).toMatchObject({ feito: true, carga: 90 });
});

const LONGO = 'Supino inclinado com halteres na máquina Smith, pegada fechada';
const PALAVRA = 'Supercalifragilisticoexpialidocioso'.repeat(2);
const fichaLonga = {
  ...FICHA_DE_HOJE,
  nome: 'Treino A · Peito, tríceps e ombro anterior',
  descricao: PALAVRA,
  exercicios: FICHA_DE_HOJE.exercicios.map((e, i) => ({
    ...e,
    nome: i === 0 ? LONGO : i === 1 ? PALAVRA : e.nome,
    ultimaCarga: 9999.99,
  })),
};

for (const largura of [320, 390, 900, 1100, 1360]) {
  for (const cor of ['light', 'dark'] as const) {
    test(`CA10: textos longos em ${largura} px, tema ${cor}, não saem da tela`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme: cor });
      await abrirTreinoDoDia(page, {
        tela: { width: largura, height: 800 },
        hoje: { dia: '2026-12-27', ficha: fichaLonga, treinos: [] },
        fichas: [fichaLonga],
      });
      const semSobra = async (passo: string) =>
        expect(await foraDoLugar(page), passo).toEqual({ sobra: 0, fora: [] });
      await expect(page.getByRole('button', { name: 'Iniciar treino' })).toBeVisible();
      await semSobra('antes');

      await page.getByRole('button', { name: 'Iniciar treino' }).click();
      await carga(page, LONGO).fill('9999,99');
      await carga(page, LONGO).press('Enter');
      await marca(page, LONGO).check();
      await semSobra('em andamento');

      await page.getByRole('button', { name: 'Concluir treino' }).click();
      await expect(page.getByText('48 min')).toBeVisible();
      await semSobra('concluído');

      await page.getByRole('button', { name: 'Treinar de novo' }).click();
      await expect(folha(page)).toBeVisible();
      await semSobra('folha');
    });
  }
}

for (const largura of [320, 360, 390, 900, 1100, 1360]) {
  test(`CA10: o campo de carga mostra o número inteiro em ${largura} px`, async ({ page }) => {
    await abrirTreinoDoDia(page, { tela: { width: largura, height: 800 } });
    await page.getByRole('button', { name: 'Iniciar treino' }).click();
    const campo = carga(page, 'Supino reto');

    for (const valor of ['102,25', '222,75', '9999,99', '8888,88', '0000,00']) {
      await campo.fill(valor);
      const sobra = await campo.evaluate((no) => no.scrollWidth - no.clientWidth);
      expect(sobra, valor).toBeLessThanOrEqual(0);
    }
  });
}

test('CA4: voltar à tela mostra o que outro aparelho gravou, antes de marcar', async ({ page }) => {
  const estado = await abrirTreinoDoDia(page);
  await page.getByRole('button', { name: 'Iniciar treino' }).click();
  await carga(page, 'Supino reto').fill('12');
  await carga(page, 'Supino reto').press('Enter');
  await expect.poll(() => estado.hoje.treinos[0].exercicios[0].carga).toBe(12);

  // O outro aparelho grava 35 kg; o navegador avisa que a tela voltou a ficar visível.
  estado.hoje.treinos[0].exercicios[0].carga = 35;
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(carga(page, 'Supino reto')).toHaveValue('35');
  await marca(page, 'Supino reto').check();

  await expect
    .poll(() => estado.hoje.treinos[0].exercicios[0])
    .toMatchObject({
      feito: true,
      carga: 35,
    });
});
