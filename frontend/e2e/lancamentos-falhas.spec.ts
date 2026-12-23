import { Locator, expect, test } from '@playwright/test';
import { gasto } from '../src/app/testes/resumo';
import { abrirFinancas, comLancamentos, dialogo } from './api-de-lancamentos';

const ERRO = 'O saldo investido ficaria negativo em 05/12/2026.';

/** Visível inteiro na janela e sem nada por cima. */
async function esperarAVista(alvo: Locator): Promise<void> {
  await expect(alvo).toBeInViewport({ ratio: 1 });
  const livre = await alvo.evaluate((no) => {
    const { left, right, top, bottom } = no.getBoundingClientRect();
    return [top + 2, (top + bottom) / 2, bottom - 2].every((y) =>
      no.contains(document.elementFromPoint((left + right) / 2, y)),
    );
  });
  expect(livre).toBe(true);
}

for (const tela of [
  { width: 320, height: 568 },
  { width: 390, height: 500 },
]) {
  for (const rolada of [false, true]) {
    const como = `${tela.width}x${tela.height}${rolada ? ', rolada até o fim' : ''}`;
    test(`CA5/CA6: em ${como}, a mensagem de falha fica à vista`, async ({ page }) => {
      await abrirFinancas(page, {
        tela,
        resumo: comLancamentos([gasto(1, 10, 'palavra '.repeat(25).trim())]),
        escrita: (rota) => rota.fulfill({ status: 409, json: { detail: ERRO } }),
      });
      await page.getByRole('button', { name: /palavra/ }).click();
      if (rolada) {
        await page.locator('dialog').evaluate((folha) => folha.scrollTo(0, folha.scrollHeight));
      }

      // Pelo teclado, para o Playwright não rolar a folha antes do envio.
      await dialogo(page).getByLabel('Valor').press('Enter');

      await esperarAVista(dialogo(page).getByRole('alert'));
    });
  }
}

test('CA10: durante o envio de uma edição, o Tab não sai da folha', async ({ page }) => {
  await abrirFinancas(page, { escrita: () => undefined });
  await page.getByRole('button', { name: /Padaria/ }).click();
  await dialogo(page).getByRole('button', { name: 'Salvar' }).click();
  await expect(dialogo(page).getByRole('button', { name: 'Excluir lançamento' })).toBeDisabled();

  for (const tecla of ['Tab', 'Shift+Tab']) {
    for (let passo = 0; passo < 4; passo++) {
      await page.keyboard.press(tecla);
      expect(await page.evaluate(() => !!document.activeElement?.closest('dialog'))).toBe(true);
    }
  }
});
