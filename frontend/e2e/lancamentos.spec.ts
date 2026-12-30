import { expect, test } from '@playwright/test';
import { RESUMO, gasto, lancamento } from '../src/app/areas/financas/dados/testes/resumo';
import {
  CELULAR,
  COMPUTADOR,
  abrirFinancas,
  comLancamentos,
  dialogo,
  gatilho,
  preencherGasto,
} from './api-de-lancamentos';

// Às 22h30 de 23/12 em São Paulo já são 10h30 de 24/12 em Tóquio: o dia é o do aparelho.
test.use({ timezoneId: 'Asia/Tokyo' });

for (const tela of [CELULAR, COMPUTADOR]) {
  const em = `em ${tela.width} px`;

  test(`CA1: ${em}, abre em Gasto com o dia do aparelho, no lugar certo`, async ({ page }) => {
    await abrirFinancas(page, { tela });

    await gatilho(page).click();

    await expect(dialogo(page).getByRole('heading')).toHaveText('Novo lançamento');
    await expect(dialogo(page).getByLabel('Tipo')).toHaveValue('GASTO');
    await expect(dialogo(page).getByLabel('Data')).toHaveValue('2026-12-24');
    const caixa = (await dialogo(page).boundingBox())!;
    if (tela === CELULAR) {
      // Painel inferior: da largura da tela, encostado embaixo.
      expect([caixa.x, caixa.width]).toEqual([0, tela.width]);
      expect(caixa.y + caixa.height).toBeCloseTo(tela.height, 0);
    } else {
      expect(caixa.width).toBe(440);
      expect(caixa.x).toBeCloseTo((tela.width - 440) / 2, 0);
      expect(caixa.y).toBeGreaterThan(40);
      expect(caixa.y + caixa.height).toBeLessThan(tela.height - 40);
    }
  });

  test(`CA3: ${em}, grava com CSRF e mostra os valores novos da API`, async ({ page }) => {
    const api = await abrirFinancas(page, { tela });
    await gatilho(page).click();
    await preencherGasto(page, '1.234,56');
    api.resumo = { ...RESUMO, saldo: 77.7 };

    await dialogo(page).getByRole('button', { name: 'Salvar' }).click();

    await expect(dialogo(page)).toBeHidden();
    await expect(page.locator('app-valor-em-dinheiro').first()).toContainText('77');
    expect(api.escritas.map((p) => p.method())).toEqual(['POST']);
    expect(api.escritas[0].headers()['x-xsrf-token']).toBe('token-de-teste');
    expect(api.escritas[0].postDataJSON()).toMatchObject({ valor: 1234.56, data: '2026-12-24' });
    await expect(gatilho(page)).toBeFocused();
  });

  test(`CA8/CA9: ${em}, edita pela linha e exclui depois de confirmar`, async ({ page }) => {
    const api = await abrirFinancas(page, { tela });

    await page.getByRole('button', { name: /Padaria/ }).click();
    await expect(dialogo(page).getByLabel('Valor')).toHaveValue('18,90');
    await dialogo(page).getByRole('button', { name: 'Excluir lançamento' }).click();
    await expect(dialogo(page)).toContainText('Padaria · R$ 18,90 · 20 dez');
    expect(api.escritas).toHaveLength(0);
    api.resumo = comLancamentos(RESUMO.ultimosLancamentos.filter(({ id }) => id !== 40));
    await dialogo(page).getByRole('button', { name: 'Excluir', exact: true }).click();

    await expect(dialogo(page)).toBeHidden();
    await expect(page.getByRole('button', { name: /Padaria/ })).toHaveCount(0);
    expect(api.escritas.map((p) => `${p.method()} ${new URL(p.url()).pathname}`)).toEqual([
      'DELETE /api/financas/lancamentos/40',
    ]);
    expect(api.escritas[0].headers()['x-xsrf-token']).toBe('token-de-teste');
    await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
  });

  test(`CA10: ${em}, só com o teclado o foco entra, dá a volta e retorna`, async ({ page }) => {
    await abrirFinancas(page, { tela });
    const linha = page.getByRole('button', { name: /Padaria/ });
    await linha.focus();
    await page.keyboard.press('Enter');
    await expect(dialogo(page).getByLabel('Tipo')).toBeFocused();

    const dentro = () => page.evaluate(() => !!document.activeElement?.closest('dialog'));
    for (const tecla of ['Tab', 'Shift+Tab']) {
      for (let passo = 0; passo < 14; passo++) {
        await page.keyboard.press(tecla);
        expect(await dentro(), `${tecla} ${passo}`).toBe(true);
      }
    }
    await page.keyboard.press('Escape');

    await expect(dialogo(page)).toBeHidden();
    await expect(linha).toBeFocused();
  });

  test(`CA10: ${em}, o "Novo" começa no valor, e Enter envia`, async ({ page }) => {
    const api = await abrirFinancas(page, { tela });
    await gatilho(page).focus();
    await page.keyboard.press('Enter');
    await expect(dialogo(page).getByLabel('Valor')).toBeFocused();
    await preencherGasto(page);
    await dialogo(page).getByLabel('Descrição').press('Enter');

    await expect(dialogo(page)).toBeHidden();
    expect(api.escritas).toHaveLength(1);
    await expect(gatilho(page)).toBeFocused();
  });
}

test('CA10: na confirmação, Esc volta ao formulário; outro Esc fecha', async ({ page }) => {
  await abrirFinancas(page);
  await page.getByRole('button', { name: /Padaria/ }).click();
  await dialogo(page).getByRole('button', { name: 'Excluir lançamento' }).click();
  await expect(dialogo(page).getByRole('button', { name: 'Voltar' })).toBeFocused();

  await page.keyboard.press('Escape');
  await expect(dialogo(page).getByRole('heading')).toHaveText('Editar lançamento');
  await page.keyboard.press('Escape');

  await expect(dialogo(page)).toBeHidden();
});

test('o fechamento forçado pelo navegador não deixa o formulário invisível', async ({ page }) => {
  await abrirFinancas(page);
  await page.getByRole('button', { name: /Padaria/ }).click();
  await dialogo(page).getByRole('button', { name: 'Excluir lançamento' }).click();

  await page.locator('dialog').evaluate((folha: HTMLDialogElement) => folha.close());

  await expect(dialogo(page).getByRole('heading')).toHaveText('Editar lançamento');
});

test('CA7: dois cliques seguidos em "Salvar" enviam um pedido só', async ({ page }) => {
  const api = await abrirFinancas(page, { escrita: () => undefined });
  await gatilho(page).click();
  await preencherGasto(page);

  await dialogo(page).getByRole('button', { name: 'Salvar' }).dblclick();

  const enviando = dialogo(page).getByRole('button', { name: 'Salvando…' });
  await expect(enviando).toBeFocused();
  await enviando.click({ force: true });
  await page.keyboard.press('Enter');
  expect(api.escritas).toHaveLength(1);
});

test('CA6: sem conexão, mostra o erro, mantém o digitado e repete só quando pedido', async ({
  page,
}) => {
  const api = await abrirFinancas(page, { escrita: (rota) => rota.abort('internetdisconnected') });
  await gatilho(page).click();
  await preencherGasto(page);

  await dialogo(page).getByRole('button', { name: 'Salvar' }).click();

  await expect(dialogo(page).getByRole('alert')).toContainText('Não houve confirmação ao salvar.');
  await expect(dialogo(page).getByLabel('Valor')).toHaveValue('12,30');
  await expect(dialogo(page).getByLabel('Categoria')).toHaveValue('1');
  expect(api.escritas).toHaveLength(1);
  await dialogo(page).getByRole('button', { name: 'Salvar' }).click();
  await expect.poll(() => api.escritas.length).toBe(2);
});

test('CA2/CA4: a categoria é só do gasto, e o campo inválido não envia', async ({ page }) => {
  const api = await abrirFinancas(page);
  await gatilho(page).click();

  await dialogo(page).getByRole('button', { name: 'Salvar' }).click();
  await expect(dialogo(page).getByLabel('Valor')).toHaveAccessibleDescription('Informe o valor.');
  await expect(dialogo(page).getByLabel('Categoria')).toHaveAccessibleDescription(
    'Escolha a categoria do gasto.',
  );
  await dialogo(page).getByLabel('Tipo').selectOption({ label: 'Resgate' });
  await expect(dialogo(page).getByLabel('Categoria')).toHaveCount(0);
  expect(api.escritas).toHaveLength(0);
});

test('a linha de ajuste abre os dados, sem formulário', async ({ page }) => {
  await abrirFinancas(page, {
    resumo: comLancamentos([lancamento(1, 'AJUSTE_SALDO', -12, -12), gasto(2, 5, 'Café')]),
  });

  await page.getByText('Ajuste de saldo').click();

  await expect(dialogo(page).getByRole('heading')).toHaveText('Ajuste de saldo');
  await expect(dialogo(page).locator('input, select, textarea')).toHaveCount(0);
  await expect(page.locator('li[appLinhaDeLancamento] button')).toHaveCount(2);
});

test('em 390 px, o "Lançar" do painel do saldo também abre', async ({ page }) => {
  await abrirFinancas(page);
  const doPainel = page.getByRole('button', { name: 'Lançar' });
  await expect(doPainel).toHaveCount(1);

  await doPainel.click();

  await expect(dialogo(page)).toBeVisible();
});
