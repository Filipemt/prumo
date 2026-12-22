import { expect, test } from '@playwright/test';

test('abre a página inicial e mostra o nome Prumo', async ({ page }) => {
  await page.goto('/');

  await expect(page).toHaveTitle('Prumo');
  await expect(page.getByRole('heading', { level: 1, name: 'Prumo', exact: true })).toBeVisible();
});
