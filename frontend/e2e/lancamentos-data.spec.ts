import { Page, expect, test } from '@playwright/test';
import { abrirFinancas, dialogo, gatilho } from './api-de-lancamentos';

// A ordem dos pedaços da data (dia, mês, ano) segue o idioma.
test.use({ locale: 'pt-BR', timezoneId: 'America/Sao_Paulo' });

const data = (page: Page) => dialogo(page).getByLabel('Data');

/** Leva o foco ao dia, o primeiro pedaço, sem escrever nada por código. */
async function focarODia(page: Page): Promise<void> {
  await dialogo(page).getByLabel('Descrição').focus();
  await page.keyboard.press('Tab');
  await expect(data(page)).toBeFocused();
}

async function teclar(page: Page, teclas: string[]): Promise<void> {
  for (const tecla of teclas) {
    await page.keyboard.press(tecla);
    // Como quem digita: a tela se redesenha entre uma tecla e outra.
    await page.evaluate(() => new Promise((pronto) => setTimeout(pronto, 100)));
  }
}

for (const [modo, abrir] of [
  ['criação', (page: Page) => gatilho(page).click()],
  ['edição', (page: Page) => page.getByRole('button', { name: /Padaria/ }).click()],
] as const) {
  for (const [caso, teclas, esperado] of [
    ['dia começado em 0', ['0', '5'], '2026-12-05'],
    ['Backspace no dia e outro dia', ['Backspace', '0', '7'], '2026-12-07'],
    ['mês começado em 0', ['ArrowRight', '0', '3'], '03'],
  ] as const) {
    test(`CA8: na ${modo}, digitar ${caso} não apaga o resto da data`, async ({ page }) => {
      await abrirFinancas(page);
      await abrir(page);
      const antes = await data(page).inputValue();
      await focarODia(page);

      await teclar(page, [...teclas]);

      await expect(data(page)).toHaveValue(
        esperado === '03' ? `2026-03-${antes.slice(8)}` : esperado,
      );
    });
  }
}
