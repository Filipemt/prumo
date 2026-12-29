import { Page, expect, test } from '@playwright/test';
import {
  CARGAS,
  RECENTES,
  URL_DOS_TREINOS,
  feito,
  treino,
  urlDasCargas,
} from '../src/app/areas/treino/dados/testes/historico';
import { simularSessao } from './sessao-simulada';

const FICHA_LONGA = 'Treino A · Peito, tríceps e ombro anterior com ênfase na parte superior';
const EXERCICIO_LONGO = 'Desenvolvimento militar com barra em pé, pegada aberta e pausa na descida';
const SEM_ESPACO = 'Supinoinclinadocomhalteresnobancodequarentaecincograus'.repeat(2);

async function abrir(page: Page): Promise<void> {
  await simularSessao(page, true);
  const longo = treino(
    50,
    '2025-12-31',
    [feito(7, EXERCICIO_LONGO, 9999.99), feito(8, SEM_ESPACO, null, true)],
    6120,
    FICHA_LONGA,
  );
  await page.route(`**${URL_DOS_TREINOS}`, (rota) =>
    rota.fulfill({ json: { treinos: [longo, ...RECENTES.slice(1)], proximo: 39 } }),
  );
  await page.route(`**${URL_DOS_TREINOS}?antes=39`, (rota) =>
    rota.fulfill({ json: { treinos: [treino(3, '2025-12-01', [])], proximo: null } }),
  );
  await page.route(`**${urlDasCargas(7)}`, (rota) =>
    rota.fulfill({
      json: { exercicioId: 7, nome: EXERCICIO_LONGO, cargas: CARGAS, proximo: null },
    }),
  );
  await page.goto('/treino/historico');
  await expect(page.getByText(FICHA_LONGA)).toBeVisible();
}

/** A moldura corta o que sobra (`overflow: clip`): a rolagem não denuncia; mede-se a caixa. */
const problemas = (page: Page, raiz: string) =>
  page.evaluate(
    (seletor) =>
      [...document.querySelectorAll<HTMLElement>(`${seletor} *:not(.so-leitor)`)]
        .filter((no) => {
          const { left, right, width } = no.getBoundingClientRect();
          const cortado =
            no.matches('h2, .rotulo-da-linha, .valor, .quando') &&
            no.scrollWidth > no.clientWidth + 1;
          return width > 0 && (cortado || left < 0 || right > window.innerWidth + 0.5);
        })
        .map((no) => `${no.tagName} ${no.className}`),
    raiz,
  );

for (const tema of ['light', 'dark'] as const) {
  for (const largura of [320, 390, 900, 1360]) {
    test(`CA5: textos longos cabem em ${largura} px, tema ${tema}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: tema });
      await page.setViewportSize({ width: largura, height: 844 });
      await abrir(page);
      expect(await problemas(page, 'app-historico-de-treino')).toEqual([]);

      const linha = page.getByRole('button', { name: new RegExp(EXERCICIO_LONGO) });
      expect((await linha.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      await linha.click();
      const folha = page.getByRole('dialog');
      await expect(folha.getByText('27 dez 2026')).toBeVisible();
      await expect(folha.getByRole('button', { name: 'Fechar' })).toBeInViewport({ ratio: 1 });
      expect(await problemas(page, 'dialog')).toEqual([]);
    });
  }
}

test('CA2 e CA3: pelo teclado, abre as cargas, volta à linha e chega ao fim', async ({ page }) => {
  await abrir(page);
  const linha = page.getByRole('button', { name: new RegExp(EXERCICIO_LONGO) });
  await linha.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog').getByText('82,5 kg')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(linha).toBeFocused();

  await page.getByRole('button', { name: 'Ver treinos anteriores' }).press('Enter');
  await expect(page.getByText('Segunda, 01 de dezembro de 2025')).toBeVisible();
  await expect(page.locator('app-painel-do-treino-feito')).toHaveCount(4);
  await expect(page.locator('section:focus h2')).toHaveText('Treino A');
});
