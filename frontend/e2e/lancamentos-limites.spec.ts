import { Page, expect, test } from '@playwright/test';
import { gasto } from '../src/app/areas/financas/dados/testes/resumo';
import {
  CELULAR,
  COMPUTADOR,
  ESTREITA,
  abrirFinancas,
  comLancamentos,
  dialogo,
} from './api-de-lancamentos';

const MAXIMO = 999_999_999_999.99;
const DESCRICAO = `${'palavra '.repeat(12)}${'x'.repeat(104)}`;
const LONGO = comLancamentos([
  gasto(1, MAXIMO, DESCRICAO, 'Manutenção do carro, IPVA e documentação do veículo'),
]);
const ERRO = 'O saldo investido ficaria negativo em 05/12/2026.';

/** Nada passa da largura da folha, e nenhum texto fica cortado dentro da própria caixa. */
async function estouros(page: Page) {
  return dialogo(page).evaluate((folha) => {
    const limite = folha.getBoundingClientRect();
    return [...folha.querySelectorAll('h2, p, label, button, .caixa, textarea, app-alerta')]
      .filter((no) => {
        const caixa = no.getBoundingClientRect();
        const cortado =
          no.scrollWidth > no.clientWidth + 1 || no.scrollHeight > no.clientHeight + 1;
        return cortado || caixa.left < limite.left || caixa.right > limite.right;
      })
      .map((no) => `${no.tagName}.${no.className}`);
  });
}

for (const tema of ['light', 'dark'] as const) {
  for (const tela of [ESTREITA, CELULAR, COMPUTADOR]) {
    test(`CA11: ${tela.width} px, tema ${tema}: texto longo e valor alto cabem`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme: tema });
      await abrirFinancas(page, {
        tela,
        resumo: LONGO,
        escrita: (rota) => rota.fulfill({ status: 409, json: { detail: ERRO } }),
      });
      await page.getByRole('button', { name: /palavra/ }).click();
      await dialogo(page).getByRole('button', { name: 'Salvar' }).click();
      await expect(dialogo(page).getByRole('alert')).toContainText(ERRO);

      // A descrição inteira está visível, sem rolagem dentro do campo.
      await expect(dialogo(page).getByLabel('Descrição')).toHaveValue(DESCRICAO);
      await expect(dialogo(page).getByLabel('Valor')).toHaveValue('999.999.999.999,99');
      expect(await estouros(page)).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(tela.width);
      const caixa = (await dialogo(page).boundingBox())!;
      expect(caixa.y).toBeGreaterThanOrEqual(0);
      expect(caixa.y + caixa.height).toBeLessThanOrEqual(tela.height + 0.5);

      for (const controle of await dialogo(page).locator('.caixa, button').all()) {
        expect((await controle.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      }
      const excluir = dialogo(page).getByRole('button', { name: 'Excluir lançamento' });
      await excluir.scrollIntoViewIfNeeded();
      await excluir.click();
      expect(await estouros(page)).toEqual([]);
    });
  }

  test(`no tema ${tema}, a folha, os campos e os botões usam as cores do design`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: tema });
    await abrirFinancas(page);
    await page.getByRole('button', { name: 'Adicionar' }).click();
    const [superficie, fundo, secundario] =
      tema === 'light'
        ? ['rgb(255, 255, 255)', 'rgb(244, 244, 242)', 'rgb(11, 11, 11)']
        : ['rgb(17, 17, 17)', 'rgb(0, 0, 0)', 'rgb(242, 240, 235)'];

    await expect(dialogo(page)).toHaveCSS('background-color', superficie);
    await expect(dialogo(page).locator('.caixa').first()).toHaveCSS('background-color', fundo);
    await expect(dialogo(page).getByRole('button', { name: 'Cancelar' })).toHaveCSS(
      'background-color',
      secundario,
    );
    await expect(dialogo(page).getByRole('button', { name: 'Salvar' })).toHaveCSS(
      'background-color',
      'rgb(255, 169, 48)',
    );
  });
}
