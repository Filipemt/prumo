import { Page, expect, test } from '@playwright/test';
import {
  TAREFAS,
  URL_DAS_TAREFAS,
  avulsa,
  diaria,
} from '../src/app/areas/tarefas/dados/testes/tarefas';
import { simularSessao } from './sessao-simulada';

const LONGO = `Ligar para a administradora do condomínio ${'semquebra'.repeat(17)}`;

async function abrirHoje(page: Page, largura: number): Promise<void> {
  await page.setViewportSize({ width: largura, height: 900 });
  await simularSessao(page, true);
  await page.route(`**${URL_DAS_TAREFAS}`, (rota) =>
    rota.fulfill({
      json: { ...TAREFAS, diarias: [diaria(1, LONGO)], avulsas: [avulsa(2, LONGO, '2026-12-29')] },
    }),
  );
  await page.goto('/');
}

const sobra = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

for (const colorScheme of ['light', 'dark'] as const) {
  test.describe(`tema ${colorScheme}`, () => {
    test.use({ colorScheme });

    for (const largura of [320, 390, 900, 1100, 1360]) {
      test(`CA7: em ${largura} px o título longo quebra dentro do painel`, async ({ page }) => {
        await abrirHoje(page, largura);
        const painel = page.getByRole('region', { name: 'Tarefas' });
        await expect(painel.getByRole('checkbox')).toHaveCount(2);
        const limite = (await painel.boundingBox())!;

        for (const texto of await painel.getByText(LONGO).all()) {
          const caixa = (await texto.boundingBox())!;
          expect(caixa.x + caixa.width).toBeLessThanOrEqual(limite.x + limite.width);
        }
        expect(await sobra(page)).toBeLessThanOrEqual(0);
      });
    }
  });
}

test('CA2: a barra de espaço marca a tarefa focada sem sair de Hoje', async ({ page }) => {
  await abrirHoje(page, 390);
  await page.route('**/api/tarefas/1/conclusoes/**', (rota) =>
    rota.fulfill({ json: diaria(1, LONGO, true) }),
  );
  const caixa = page.getByRole('checkbox').first();

  await caixa.focus();
  await page.keyboard.press('Space');

  await expect(caixa).toBeChecked();
  await expect(page.getByRole('progressbar', { name: 'Feito hoje' })).toHaveAttribute(
    'aria-valuetext',
    '1 de 2',
  );
  await expect(page).toHaveURL(/\/$/);
});
