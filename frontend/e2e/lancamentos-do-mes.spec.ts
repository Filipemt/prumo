import { expect, test } from '@playwright/test';
import { gasto, lancamento } from '../src/app/areas/financas/dados/testes/resumo';
import { abrirComMes, carregarMais, esperarAVista, linhas, muitos, verTodos } from './api-da-lista';
import { CELULAR, COMPUTADOR, ESTREITA, dialogo } from './api-de-lancamentos';

test.use({ timezoneId: 'Asia/Tokyo' });

const LONGO = 'descricaomuitolongasemespaco'.repeat(7);
const SEIS = [
  { ...gasto(6, 999999999999.99, LONGO, 'Restaurante'), data: '2026-12-22' },
  lancamento(5, 'RECEITA', 999999999999.99, 999999999999.99, 'palavra '.repeat(25).trim()),
  lancamento(4, 'INVESTIMENTO', 999999999999.99, -999999999999.99),
  lancamento(3, 'RESGATE', 80, 80),
  lancamento(2, 'AJUSTE_SALDO', -999999999999.99, -999999999999.99),
  lancamento(1, 'AJUSTE_INVESTIDO', 45, 0),
];

for (const tela of [ESTREITA, CELULAR, COMPUTADOR]) {
  const em = `em ${tela.width} px`;

  test(`CA1/CA5: ${em}, "Ver todos" abre a lista e voltar mantém o mês`, async ({ page }) => {
    await abrirComMes(page, muitos(3), { tela });
    await verTodos(page).scrollIntoViewIfNeeded();
    await esperarAVista(verTodos(page));
    const alvo = (await verTodos(page).boundingBox())!;
    expect(alvo.height).toBeGreaterThanOrEqual(44);
    // Numa linha só, mesmo com o título do painel quebrando.
    const alturas = await verTodos(page).evaluate((link) => {
      const trecho = document.createRange();
      trecho.selectNodeContents(link);
      return [...trecho.getClientRects()].map(({ top }) => Math.round(top / 10));
    });
    expect(Math.max(...alturas) - Math.min(...alturas)).toBeLessThanOrEqual(1);

    await verTodos(page).click();

    await expect(page).toHaveURL(/\/financas\/lancamentos\?mes=2026-12$/);
    await expect(page).toHaveTitle('Finanças · Prumo');
    await expect(linhas(page)).toHaveCount(3);
    await page.getByRole('link', { name: 'Voltar a Finanças' }).click();
    await expect(page).toHaveURL(/\/financas\?mes=2026-12$/);
    await page.goBack();
    await expect(linhas(page)).toHaveCount(3);
  });

  for (const tema of ['light', 'dark'] as const) {
    test(`CA7: ${em}, no tema ${tema}, textos longos e valores altos cabem`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: tema });
      await abrirComMes(page, SEIS, { tela });
      await verTodos(page).click();
      await expect(linhas(page)).toHaveCount(6);

      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(tela.width);
      for (const valor of await linhas(page).locator('.valor').all()) {
        const caixa = (await valor.boundingBox())!;
        expect(caixa.x).toBeGreaterThanOrEqual(0);
        expect(caixa.x + caixa.width).toBeLessThanOrEqual(tela.width);
      }
      // Toda linha abre, inclusive as de ajuste.
      await expect(linhas(page).locator('button')).toHaveCount(6);
    });
  }

  test(`CA3: ${em}, chega a todos os 320, sem repetir nem faltar`, async ({ page }) => {
    const api = await abrirComMes(page, muitos(320), { tela });
    await verTodos(page).click();

    for (const mostrados of [100, 200, 300]) {
      await expect(linhas(page)).toHaveCount(mostrados);
      // Entre uma página e outra, algo muda em outra aba.
      if (mostrados === 200) {
        api.todos = api.todos.filter(({ id }) => id !== 300);
      }
      await carregarMais(page).scrollIntoViewIfNeeded();
      const rolagem = await page.evaluate(() => window.scrollY);
      await carregarMais(page).click();
      await expect(linhas(page)).not.toHaveCount(mostrados);
      // O que chega entra abaixo de onde se estava: a página não pula.
      // A folga é de uma linha: a excluída em outra aba sai de cima, e o navegador compensa.
      expect(Math.abs((await page.evaluate(() => window.scrollY)) - rolagem)).toBeLessThan(80);
    }

    await expect(linhas(page)).toHaveCount(319);
    await expect(carregarMais(page)).toHaveCount(0);
    expect(await linhas(page).locator('.descricao').allTextContents()).toEqual(
      api.todos.map(({ descricao }) => descricao),
    );
    const dias = await page.locator('app-lancamentos-do-mes section h2').allTextContents();
    expect(new Set(dias).size).toBe(dias.length);
  });
}

for (const tela of [{ width: 320, height: 568 }, { width: 390, height: 500 }, COMPUTADOR]) {
  test(`em ${tela.width}x${tela.height}, a falha ao carregar mais fica à vista e a lista fica`, async ({
    page,
  }) => {
    let falhar = true;
    await abrirComMes(page, muitos(150), {
      tela,
      leitura: (rota, pagina) => falhar && pagina === 1 && !!rota.abort(),
    });
    await verTodos(page).click();

    await carregarMais(page).click();

    const tentar = page.getByRole('button', { name: 'Tentar de novo' });
    await esperarAVista(page.getByRole('alert'));
    await esperarAVista(tentar);
    await expect(tentar).toBeFocused();
    await expect(linhas(page)).toHaveCount(100);
    falhar = false;
    await page.keyboard.press('Enter');
    await expect(linhas(page)).toHaveCount(150);
    await expect(linhas(page).nth(100).locator('button')).toBeFocused();
  });
}

for (const [caso, teclas, restam] of [
  ['de dia', [] as string[], 60],
  ['para outro mês', ['ArrowRight'], 59],
] as const) {
  test(`CA4: editar digitando e mudar a data ${caso} mantém a rolagem e o foco à vista`, async ({
    page,
  }) => {
    const api = await abrirComMes(page, muitos(60));
    await verTodos(page).click();
    await linhas(page).nth(30).locator('button').click();
    const rolagem = await page.evaluate(() => window.scrollY);
    const descricao = dialogo(page).getByLabel('Descrição');
    await descricao.clear();
    await descricao.pressSequentially('Feira de exemplo');
    // Tecla a tecla no campo de data: sem seta, o "02" vai no dia; com a seta, no mês.
    await page.keyboard.press('Tab');
    for (const tecla of teclas) {
      await page.keyboard.press(tecla);
    }
    await page.keyboard.type('02');

    await dialogo(page).getByRole('button', { name: 'Salvar' }).click();

    await expect(dialogo(page)).toBeHidden();
    await expect(linhas(page)).toHaveCount(restam);
    await expect(page.getByRole('button', { name: /Feira de exemplo/ })).toHaveCount(restam - 59);
    const salvo = api.todos.find(({ descricao }) => descricao === 'Feira de exemplo')!;
    expect(salvo.data).toBe(teclas.length ? '2026-02-12' : '2026-12-02');
    await expect(linhas(page).nth(30).locator('button')).toBeFocused();
    await expect(linhas(page).nth(30).locator('button')).toBeInViewport({ ratio: 1 });
    expect(Math.abs((await page.evaluate(() => window.scrollY)) - rolagem)).toBeLessThan(120);
  });
}

test('CA4: excluir o último de um dia mantém a rolagem', async ({ page }) => {
  const todos = muitos(40);
  todos[20] = { ...todos[20], descricao: 'Sozinho' };
  const sozinho = todos.filter((item) => item.data !== todos[20].data || item.id === todos[20].id);
  await abrirComMes(page, sozinho);
  await verTodos(page).click();
  await page.getByRole('button', { name: /Sozinho/ }).click();
  const rolagem = await page.evaluate(() => window.scrollY);
  const dias = await page.locator('app-lancamentos-do-mes section h2').count();

  await dialogo(page).getByRole('button', { name: 'Excluir lançamento' }).click();
  await dialogo(page).getByRole('button', { name: 'Excluir', exact: true }).click();

  await expect(page.locator('app-lancamentos-do-mes section h2')).toHaveCount(dias - 1);
  await expect(page.locator('app-lancamentos-do-mes li button:focus')).toBeInViewport();
  expect(Math.abs((await page.evaluate(() => window.scrollY)) - rolagem)).toBeLessThan(120);
});

test('a data fica só no título do dia, e o nome da linha não a repete', async ({ page }) => {
  await abrirComMes(page, [gasto(3, 45.9, '', 'Restaurante'), gasto(2, 18.9, 'Padaria')]);
  await verTodos(page).click();

  await expect(page.getByRole('heading', { name: '20 de dezembro' })).toBeVisible();
  await expect(linhas(page).first().locator('button')).toHaveAccessibleName('Restaurante − 45,90');
  await expect(linhas(page).nth(1).locator('button')).toHaveAccessibleName(
    'Padaria Mercado − 18,90',
  );
  await expect(linhas(page).first().locator('.detalhes')).toHaveCount(0);
  // Só com o título, a linha continua com a área de toque mínima.
  const caixa = (await linhas(page).first().locator('button').boundingBox())!;
  expect(caixa.height).toBeGreaterThanOrEqual(44);
});

test('CA5: recarregar mantém o mês do endereço, e o menu segue em Finanças', async ({ page }) => {
  await abrirComMes(page, [{ ...gasto(1, 10, 'Antigo'), data: '2026-11-05' }]);
  await page.goto('/financas/lancamentos?mes=2026-11');
  await expect(linhas(page)).toHaveCount(1);

  await page.reload();

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Novembro 2026');
  await expect(linhas(page)).toHaveCount(1);
  await expect(page.locator('app-barra-inferior [aria-current="page"]')).toHaveText('Finanças');
});

test('CA6: carregando, erro com "Tentar de novo" e vazio', async ({ page }) => {
  let segurar = true;
  const api = await abrirComMes(page, [], { leitura: () => segurar });
  await verTodos(page).click();
  await expect(page.locator('app-carregando-lancamentos')).toBeVisible();
  await expect(page.getByText('Nenhum')).toHaveCount(0);

  await page.getByRole('link', { name: 'Treino' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Treino do dia');
  segurar = false;
  await page.goBack();

  await expect(page.getByText('Nenhum lançamento em dezembro')).toBeVisible();
  expect(api.leituras.length).toBeGreaterThan(1);
});

test('sair da tela com "Carregar mais" em curso não deixa erro nem estado para trás', async ({
  page,
}) => {
  const erros: string[] = [];
  page.on('pageerror', (erro) => erros.push(erro.message));
  let segurar = false;
  await abrirComMes(page, muitos(150), { leitura: (_rota, pagina) => segurar && pagina === 1 });
  await verTodos(page).click();
  await expect(linhas(page)).toHaveCount(100);
  segurar = true;
  await carregarMais(page).click();

  await page.getByRole('link', { name: 'Treino' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Treino do dia');
  segurar = false;
  await page.getByRole('link', { name: 'Finanças' }).click();
  await verTodos(page).click();

  await expect(linhas(page)).toHaveCount(100);
  await expect(carregarMais(page)).toBeVisible();
  expect(erros).toEqual([]);
});

test('sair da tela durante uma exclusão que falha avisa em Finanças', async ({ page }) => {
  await abrirComMes(page, muitos(3));
  const envios: import('@playwright/test').Route[] = [];
  await page.route('**/api/financas/lancamentos/*', (rota) => void envios.push(rota));
  await verTodos(page).click();
  await linhas(page).first().locator('button').click();
  await dialogo(page).getByRole('button', { name: 'Excluir lançamento' }).click();
  await dialogo(page).getByRole('button', { name: 'Excluir', exact: true }).click();
  await expect.poll(() => envios.length).toBe(1);

  await page.goBack();
  await expect(page.locator('app-resumo-do-mes')).toBeVisible();
  await expect(dialogo(page)).toHaveCount(0);
  await envios[0].abort();

  await esperarAVista(page.getByRole('alert').filter({ hasText: 'R$' }));
});
