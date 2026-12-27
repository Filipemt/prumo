import { expect, test } from '@playwright/test';
import { abrirFinancas } from './api-de-lancamentos';

/** No histórico do navegador de verdade: o `TestBed` usa um falso. */
test('10021.2: abrir a lista sem mês não deixa uma entrada a mais no histórico', async ({
  page,
}) => {
  await abrirFinancas(page);
  await page.route('**/api/financas/lancamentos**', (rota) =>
    rota.fulfill({ json: { itens: [], totalItens: 0, totalPaginas: 0 } }),
  );
  await page.goto('/financas/lancamentos');
  await expect(page).toHaveURL(/\/financas\/lancamentos\?mes=2026-12$/);

  await page.goBack();

  await expect(page).toHaveURL(/\/financas$/);
});
