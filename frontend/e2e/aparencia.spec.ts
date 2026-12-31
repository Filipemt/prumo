import { expect, test } from '@playwright/test';
import { simularSessao } from './sessao-simulada';

const CELULAR = { width: 390, height: 844 };
const COMPUTADOR = { width: 1360, height: 900 };

for (const [tema, fundo] of [
  ['light', 'rgb(244, 244, 242)'],
  ['dark', 'rgb(0, 0, 0)'],
] as const) {
  for (const rota of ['/entrar', '/']) {
    test(`CA7: ${rota} segue o tema ${tema} do aparelho`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: tema });
      await simularSessao(page, rota === '/');

      await page.goto(rota);

      await expect(page.locator('h1')).toBeVisible();
      await expect(page.locator('body')).toHaveCSS('background-color', fundo);
    });
  }
}

test('CA8: no celular aparece a barra inferior, sem o menu lateral', async ({ page }) => {
  await page.setViewportSize(CELULAR);
  await simularSessao(page, true);

  await page.goto('/');

  await expect(page.locator('app-barra-inferior')).toBeVisible();
  await expect(page.locator('app-menu-lateral')).toBeHidden();
  await expect(page.getByRole('button', { name: 'Conta' })).toBeInViewport();
});

test('CA8: no computador aparece o menu lateral, sem a barra inferior', async ({ page }) => {
  await page.setViewportSize(COMPUTADOR);
  await simularSessao(page, true);

  await page.goto('/');

  await expect(page.locator('app-menu-lateral')).toBeVisible();
  await expect(page.locator('app-barra-inferior')).toBeHidden();
  await expect(page.getByRole('button', { name: 'Conta' })).toBeInViewport();
});

test('no celular, as áreas de toque têm ao menos 44 px', async ({ page }) => {
  await page.setViewportSize(CELULAR);
  await simularSessao(page, true);
  await page.goto('/');
  await page.getByRole('button', { name: 'Conta' }).click();

  const alvos = page.locator('app-barra-inferior nav > *, .conta-no-topo button');
  await expect(alvos).toHaveCount(7);
  for (const alvo of await alvos.all()) {
    const caixa = await alvo.boundingBox();
    expect(caixa?.width).toBeGreaterThanOrEqual(44);
    expect(caixa?.height).toBeGreaterThanOrEqual(44);
  }
});

for (const tela of [CELULAR, COMPUTADOR]) {
  test(`em ${tela.width} px a mensagem e o botão de Entrar cabem na largura`, async ({ page }) => {
    await page.setViewportSize(tela);
    await simularSessao(page, false);

    await page.goto('/entrar?erro=nao_autorizado');

    // A tela corta o que sobra (o halo), então medir a rolagem não acharia o estouro.
    for (const parte of [page.getByRole('alert'), page.getByRole('link')]) {
      await expect(parte).toBeInViewport({ ratio: 1 });
    }
  });
}

test('Entrar funciona pelo teclado', async ({ page }) => {
  await simularSessao(page, false);
  await page.route('**/api/auth/login/google', (rota) => rota.fulfill({ body: 'Google simulado' }));
  await page.goto('/entrar');
  const botao = page.getByRole('link', { name: 'Continuar com Google' });
  await expect(botao).toBeVisible();

  await page.keyboard.press('Tab');
  await expect(botao).toBeFocused();
  await page.keyboard.press('Enter');

  await expect(page).toHaveURL(/\/api\/auth\/login\/google$/);
});

test('o menu da conta funciona pelo teclado', async ({ page }) => {
  await page.setViewportSize(COMPUTADOR);
  await simularSessao(page, true);
  await page.goto('/');
  const conta = page.getByRole('button', { name: 'Conta' });
  const sair = page.getByRole('button', { name: 'Sair' });
  const preferencias = page.getByRole('link', { name: 'Preferências' });
  // O painel é desenhado no quadro seguinte; sem esperar, o Tab sairia antes de ele existir.
  const abrir = async () => {
    await conta.focus();
    await page.keyboard.press('Enter');
    await expect(sair).toBeVisible();
  };

  await abrir();
  await page.keyboard.press('Tab');
  await expect(preferencias).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(sair).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(sair).toHaveCount(0);
  await expect(conta).toBeFocused();

  await abrir();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await expect(sair).toHaveCount(0);

  await abrir();
  await page.keyboard.press('Shift+Tab');
  await expect(sair).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Agenda' })).toBeFocused();
});
