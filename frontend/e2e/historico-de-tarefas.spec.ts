import { Page, expect, test } from '@playwright/test';
import {
  RECENTES,
  URL_DO_HISTORICO,
  pagina,
} from '../src/app/areas/tarefas/dados/testes/historico';
import { TAREFAS, URL_DAS_TAREFAS } from '../src/app/areas/tarefas/dados/testes/tarefas';
import { simularSessao } from './sessao-simulada';

const LONGO =
  'Separar os documentos do imposto de renda, incluindo informes de rendimentos, recibos ' +
  'médicos e notas fiscais, e enviar tudo para a contadora antes do fim do ano';
const SEM_ESPACO = 'Devolverolivrodabibliotecacentralantesdorecesso'.repeat(3);

async function abrirComTitulosLongos(page: Page): Promise<void> {
  await simularSessao(page, true);
  await page.route(`**${URL_DAS_TAREFAS}`, (rota) => rota.fulfill({ json: TAREFAS }));
  const dias = [
    {
      dia: '2025-12-31',
      tarefas: [
        { id: 1, tipo: 'AVULSA' as const, titulo: LONGO },
        { id: 2, tipo: 'DIARIA' as const, titulo: SEM_ESPACO },
      ],
    },
  ];
  await page.route(`**${URL_DO_HISTORICO}`, (rota) =>
    rota.fulfill({ json: pagina([...RECENTES, ...dias], '2025-12-31') }),
  );
  await page.goto('/tarefas/historico');
  await expect(page.getByText(LONGO)).toBeVisible();
}

for (const tema of ['light', 'dark'] as const) {
  for (const largura of [320, 390, 900, 1360]) {
    test(`CA6: títulos longos cabem em ${largura} px, tema ${tema}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: tema });
      await page.setViewportSize({ width: largura, height: 844 });
      await abrirComTitulosLongos(page);

      // A moldura corta o que sobra (`overflow: clip`): a rolagem não denuncia; mede-se a caixa.
      const foraDaTela = await page.evaluate(() =>
        [...document.querySelectorAll('app-historico-de-tarefas *:not(.so-leitor)')]
          .filter((no) => {
            const { left, right, width } = no.getBoundingClientRect();
            return width > 0 && (left < 0 || right > window.innerWidth + 0.5);
          })
          .map((no) => no.tagName),
      );
      expect(foraDaTela).toEqual([]);

      // Cortado é o que não cabe na própria caixa.
      const cortados = await page
        .locator('app-historico-de-tarefas li .titulo')
        .evaluateAll((titulos) => titulos.filter((t) => t.scrollWidth > t.clientWidth + 1).length);
      expect(cortados).toBe(0);
    });
  }
}

for (const largura of [320, 390, 900, 1360]) {
  test(`CA1 e CA4: de Tarefas ao histórico e de volta em ${largura} px`, async ({ page }) => {
    await page.setViewportSize({ width: largura, height: 844 });
    await abrirComTitulosLongos(page);
    await page.getByRole('link', { name: 'Voltar a Tarefas' }).click();

    const historico = page.getByRole('link', { name: 'Histórico' });
    await expect(historico).toBeInViewport({ ratio: 1 });
    const caixa = await historico.boundingBox();
    expect(caixa!.height).toBeGreaterThanOrEqual(44);
    // O link não pode espremer o "voltar" do celular.
    if (largura < 900) {
      const voltar = await page.getByRole('link', { name: 'Voltar a Hoje' }).boundingBox();
      expect(voltar!.width).toBeGreaterThanOrEqual(44);
    }

    // No celular, o link também não pode cruzar o botão da conta.
    if (largura < 900) {
      const conta = (await page.locator('.conta-no-topo button').boundingBox())!;
      const link = (await historico.boundingBox())!;
      const cruza =
        link.x < conta.x + conta.width &&
        link.x + link.width > conta.x &&
        link.y < conta.y + conta.height &&
        link.y + link.height > conta.y;
      expect(cruza).toBe(false);
    }

    await historico.click();
    await expect(page).toHaveURL('/tarefas/historico');
  });
}
