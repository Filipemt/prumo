import { expect, test } from '@playwright/test';
import { simularSessao } from './sessao-simulada';

test('sem sessão, a página inicial é Entrar e mostra o nome Prumo', async ({ page }) => {
  await simularSessao(page, false);

  await page.goto('/');

  await expect(page).toHaveURL(/\/entrar$/);
  await expect(page).toHaveTitle('Prumo');
  await expect(page.getByRole('main').getByText('Prumo', { exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Continuar com Google' })).toBeVisible();
});
