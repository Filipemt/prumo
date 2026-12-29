import { Locator, Page, Route, expect, test } from '@playwright/test';
import { gasto } from '../src/app/areas/financas/dados/testes/resumo';
import {
  CELULAR,
  abrirFinancas,
  comLancamentos,
  dialogo,
  gatilho,
  preencherGasto,
} from './api-de-lancamentos';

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

/** Segura as escritas para o teste decidir quando cada uma falha. */
async function abrirSegurandoEnvios(page: Page) {
  const envios: Route[] = [];
  await abrirFinancas(page, { tela: CELULAR, escrita: (rota) => void envios.push(rota) });
  async function enviarEFechar(valor: string): Promise<void> {
    await gatilho(page).click();
    await preencherGasto(page, valor);
    await dialogo(page).getByRole('button', { name: 'Salvar' }).click();
    await expect(dialogo(page).getByRole('button', { name: 'Salvando…' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialogo(page)).toBeHidden();
  }
  return { envios, enviarEFechar };
}

const aviso = (page: Page) => page.getByRole('alert').filter({ hasText: 'R$' });

test('CA6: a falha de um envio fechado espera a volta a Finanças', async ({ page }) => {
  const { envios, enviarEFechar } = await abrirSegurandoEnvios(page);
  await enviarEFechar('10');
  await page.getByRole('link', { name: 'Treino' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Treino do dia');

  await envios[0].abort();
  await page.getByRole('link', { name: 'Finanças' }).click();

  await esperarAVista(aviso(page));
  await expect(aviso(page)).toContainText('R$ 10,00');
});

test('CA6: a falha aparece por cima de outra folha e não some ao gravar', async ({ page }) => {
  const { envios, enviarEFechar } = await abrirSegurandoEnvios(page);
  await enviarEFechar('10');
  await gatilho(page).click();
  await preencherGasto(page, '20');

  await envios[0].abort();
  await esperarAVista(dialogo(page).getByRole('alert'));
  await dialogo(page).getByRole('button', { name: 'Salvar' }).click();
  await expect.poll(() => envios.length).toBe(2);
  await envios[1].fulfill({ json: {} });

  await expect(dialogo(page)).toBeHidden();
  await expect(aviso(page)).toContainText('R$ 10,00');
});

test('CA6: duas falhas ficam no mesmo aviso até "Dispensar"', async ({ page }) => {
  const { envios, enviarEFechar } = await abrirSegurandoEnvios(page);
  await enviarEFechar('10');
  await enviarEFechar('20');

  await envios[0].abort();
  await envios[1].abort();

  await expect(aviso(page)).toHaveCount(1);
  await expect(aviso(page).getByRole('listitem')).toHaveCount(2);
  await aviso(page).getByRole('button', { name: 'Dispensar' }).click();
  await expect(aviso(page)).toHaveCount(0);
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
});

test('CA6: com a página rolada até o fim, o aviso do envio fechado fica à vista', async ({
  page,
}) => {
  const { envios, enviarEFechar } = await abrirSegurandoEnvios(page);
  await enviarEFechar('10');
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(200);

  await envios[0].abort();

  await esperarAVista(aviso(page));
});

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

test('CA4: descrição colada com mais de 200 caracteres não é cortada nem enviada', async ({
  page,
}) => {
  let enviados = 0;
  await abrirFinancas(page, { escrita: () => void enviados++ });
  await gatilho(page).click();
  await preencherGasto(page);
  const descricao = dialogo(page).getByLabel('Descrição');
  await descricao.focus();

  // Como uma colagem: passa pelo mesmo limite que o navegador aplica ao teclado.
  await page.keyboard.insertText('x'.repeat(201));
  await dialogo(page).getByRole('button', { name: 'Salvar' }).click();

  await expect(descricao).toHaveValue('x'.repeat(201));
  await expect(descricao).toHaveAccessibleDescription('Use até 200 caracteres.');
  expect(enviados).toBe(0);
});
