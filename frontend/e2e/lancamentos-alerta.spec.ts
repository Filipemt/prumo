import { Locator, Page, Route, expect, test } from '@playwright/test';
import { abrirFinancas, dialogo, gatilho, preencherGasto } from './api-de-lancamentos';

/** Medidas e cores do componente "Alerta" do Penpot, em cada tema. */
const TEMAS = {
  light: { fundo: 'rgb(252, 237, 235)', perigo: 'rgb(179, 38, 30)', apoio: 'rgb(102, 102, 102)' },
  dark: { fundo: 'rgb(42, 20, 18)', perigo: 'rgb(255, 138, 122)', apoio: 'rgb(142, 142, 142)' },
};

async function falharAoSalvar(page: Page, resposta: (rota: Route) => unknown): Promise<Locator> {
  await abrirFinancas(page, { escrita: resposta });
  await gatilho(page).click();
  await preencherGasto(page);
  await dialogo(page).getByRole('button', { name: 'Salvar' }).click();
  return dialogo(page).getByRole('alert');
}

const estilo = (alvo: Locator, propriedades: string[]) =>
  alvo.evaluate((no, nomes) => {
    const calculado = getComputedStyle(no);
    return Object.fromEntries(nomes.map((nome) => [nome, calculado.getPropertyValue(nome)]));
  }, propriedades);

const LETRA = ['color', 'font-size', 'font-weight', 'line-height'];

for (const tema of ['light', 'dark'] as const) {
  test(`Alerta do design: título e texto, no tema ${tema}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: tema });
    const alerta = await falharAoSalvar(page, (rota) => rota.abort());
    const titulo = alerta.getByText('Não houve confirmação ao salvar.', { exact: true });
    const texto = alerta.getByText('Tente de novo ou feche e confira a lista.', { exact: true });

    expect(
      await estilo(alerta, ['padding', 'column-gap', 'border-radius', 'background-color']),
    ).toEqual({
      padding: '12px 14px',
      'column-gap': '10px',
      'border-radius': '12px',
      'background-color': TEMAS[tema].fundo,
    });
    expect(await estilo(alerta.locator('app-icone'), ['width', 'height'])).toEqual({
      width: '16px',
      height: '16px',
    });
    expect(await estilo(titulo, LETRA)).toEqual({
      color: TEMAS[tema].perigo,
      'font-size': '13px',
      'font-weight': '600',
      'line-height': '17.55px',
    });
    expect(await estilo(texto, LETRA)).toEqual({
      color: TEMAS[tema].apoio,
      'font-size': '13px',
      'font-weight': '400',
      'line-height': '18.2px',
    });
    const [acima, abaixo] = [await titulo.boundingBox(), await texto.boundingBox()];
    expect(abaixo!.y - (acima!.y + acima!.height)).toBeCloseTo(2, 0);
  });
}

test('Alerta do design: a mensagem única da API vai só no título', async ({ page }) => {
  const detail = 'O saldo investido ficaria negativo em 05/12/2026.';
  const alerta = await falharAoSalvar(page, (rota) =>
    rota.fulfill({ status: 409, json: { detail } }),
  );

  await expect(alerta.getByText(detail)).toHaveCSS('font-weight', '600');
  await expect(alerta.locator('p')).toHaveCount(1);
});
