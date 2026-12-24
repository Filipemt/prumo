import { Locator, Page, expect, test } from '@playwright/test';
import { abrirFinancas, dialogo, gatilho, preencherGasto } from './api-de-lancamentos';

const BAIXAS = [
  { width: 320, height: 568 },
  { width: 390, height: 500 },
];

/** Nenhum ponto do campo com foco está debaixo do aviso preso no alto da folha. */
const coberto = (page: Page) =>
  page.evaluate(() => {
    const foco = document.activeElement as HTMLElement;
    const { left, right, top, bottom } = (foco.closest('.caixa') ?? foco).getBoundingClientRect();
    return [top + 2, (top + bottom) / 2, bottom - 2].some((y) =>
      document.elementFromPoint((left + right) / 2, y)?.closest('.avisos'),
    );
  });

async function percorrerParaCima(page: Page, ultimo: Locator): Promise<void> {
  await ultimo.focus();
  for (let passo = 0; passo < 14; passo++) {
    const dentro = await page.evaluate(
      () => !!document.activeElement?.closest('dialog form, dialog fieldset'),
    );
    if (dentro) {
      expect(await coberto(page), `passo ${passo}`).toBe(false);
    }
    await page.keyboard.press('Shift+Tab');
  }
}

for (const tela of BAIXAS) {
  for (const falhas of [1, 3, 6]) {
    test(`10019.2: em ${tela.width}x${tela.height} com ${falhas} falha(s), o aviso não cobre o foco`, async ({
      page,
    }) => {
      const envios: import('@playwright/test').Route[] = [];
      await abrirFinancas(page, { tela, escrita: (rota) => void envios.push(rota) });
      for (let n = 0; n < falhas; n++) {
        await gatilho(page).click();
        await preencherGasto(page);
        await dialogo(page).getByRole('button', { name: 'Salvar' }).click();
        await expect.poll(() => envios.length).toBe(n + 1);
        await page.keyboard.press('Escape');
        await expect(dialogo(page)).toBeHidden();
      }
      await Promise.all(envios.map((rota) => rota.abort()));
      await gatilho(page).click();
      await expect(dialogo(page).getByRole('alert')).toBeVisible();
      await page.locator('dialog').evaluate((folha) => folha.scrollTo(0, folha.scrollHeight));

      await percorrerParaCima(page, dialogo(page).getByRole('button', { name: 'Salvar' }));
    });
  }
}

test('10019.2: o aviso que cresce com o campo já em foco não o cobre', async ({ page }) => {
  const envios: import('@playwright/test').Route[] = [];
  const tela = BAIXAS[0];
  await abrirFinancas(page, { tela, escrita: (rota) => void envios.push(rota) });
  for (let n = 0; n < 3; n++) {
    await gatilho(page).click();
    await preencherGasto(page);
    await dialogo(page).getByRole('button', { name: 'Salvar' }).click();
    await expect.poll(() => envios.length).toBe(n + 1);
    await page.keyboard.press('Escape');
    await expect(dialogo(page)).toBeHidden();
  }
  await gatilho(page).click();
  await envios[0].abort();
  const aviso = dialogo(page).getByRole('alert');
  await expect(aviso.getByRole('listitem')).toHaveCount(1);
  // O campo encostado logo abaixo do aviso, com o foco nele.
  await dialogo(page).getByLabel('Valor').focus();
  await page.locator('dialog').evaluate((folha) => {
    const campo = folha.querySelector('[name="valor"]')!.closest('.caixa')!;
    const preso = folha.querySelector('.avisos')!;
    folha.scrollTop += campo.getBoundingClientRect().top - preso.getBoundingClientRect().bottom - 2;
  });
  expect(await coberto(page)).toBe(false);

  await envios[1].abort();
  await envios[2].abort();
  await expect(aviso.getByRole('listitem')).toHaveCount(3);

  await expect.poll(() => coberto(page)).toBe(false);
});

for (const acao of ['criar', 'editar'] as const) {
  test(`10019.1: ${acao} com o corpo do sucesso cortado não vira recusa`, async ({ page }) => {
    const api = await abrirFinancas(page, {
      escrita: (rota) =>
        rota.fulfill({
          status: acao === 'criar' ? 201 : 200,
          contentType: 'application/json',
          body: '{"lancamento":{"id":',
        }),
    });
    if (acao === 'criar') {
      await gatilho(page).click();
      await preencherGasto(page);
    } else {
      await page.getByRole('button', { name: /Padaria/ }).click();
    }
    await dialogo(page).getByRole('button', { name: 'Salvar' }).click();

    await expect(dialogo(page).getByRole('alert')).toContainText(
      'Não houve confirmação ao salvar.',
    );
    const antes = api.consultas;
    await dialogo(page).getByRole('button', { name: 'Cancelar' }).click();
    await expect.poll(() => api.consultas).toBe(antes + 1);
  });
}

for (const tema of ['light', 'dark'] as const) {
  test(`10019.5: no tema ${tema}, a seleção tem a seta do design e não a do navegador`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: tema });
    await abrirFinancas(page);
    await gatilho(page).click();
    const campo = dialogo(page).getByLabel('Tipo');

    await expect(campo).toHaveCSS('appearance', 'none');
    await expect(campo).toHaveCSS('padding-left', '0px');
    const moldura = dialogo(page).locator('app-campo-de-selecao').first();
    const seta = (await moldura.locator('app-icone').boundingBox())!;
    const caixa = (await moldura.locator('.caixa').boundingBox())!;
    expect([seta.width, seta.height]).toEqual([16, 16]);
    expect(caixa.x + caixa.width - (seta.x + seta.width)).toBeCloseTo(13, 0);
    // A seta não rouba o toque: quem abre a lista é o campo, até a borda.
    expect(
      await campo.evaluate(
        (no, [x, y]) => document.elementFromPoint(x, y) === no,
        [seta.x + 8, seta.y + 8],
      ),
    ).toBe(true);
  });
}
