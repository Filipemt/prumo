import { Page, expect, test } from '@playwright/test';
import type { SituacaoDaAgenda } from '../src/app/areas/agenda/dados/conexao';
import type { Evento } from '../src/app/areas/agenda/dados/evento';
import { URL_DA_SITUACAO, evento } from '../src/app/areas/agenda/dados/testes/eventos';
import { simularSessao } from './sessao-simulada';

const LONGO = `Reunião com a administradora ${'semquebra'.repeat(17)}`;
const EVENTOS: Evento[] = [
  evento({
    id: 'longo',
    titulo: LONGO,
    inicio: '2026-12-20T09:00:00-03:00',
    fim: '2026-12-20T10:00:00-03:00',
  }),
];

async function abrirHoje(
  page: Page,
  largura: number,
  situacao: SituacaoDaAgenda = 'CONECTADA',
  eventos = EVENTOS,
): Promise<void> {
  await page.setViewportSize({ width: largura, height: 900 });
  await page.clock.setFixedTime(new Date('2026-12-20T13:40:00Z'));
  await simularSessao(page, true);
  await page.route(`**${URL_DA_SITUACAO}`, (rota) => rota.fulfill({ json: { situacao } }));
  await page.route('**/api/agenda/eventos?*', (rota) => rota.fulfill({ json: { eventos } }));
  await page.goto('/');
}

const painel = (page: Page) => page.getByRole('region', { name: 'Agenda' });
const sobra = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

for (const largura of [320, 390, 900, 1100, 1360]) {
  test(`em ${largura} px o título longo do evento quebra dentro do painel`, async ({ page }) => {
    await abrirHoje(page, largura);
    const titulo = painel(page).getByText(LONGO);
    await expect(titulo).toBeVisible();

    const limite = (await painel(page).boundingBox())!;
    const caixa = (await titulo.boundingBox())!;

    expect(caixa.x + caixa.width).toBeLessThanOrEqual(limite.x + limite.width);
    expect(await sobra(page)).toBeLessThanOrEqual(0);
  });
}

test('CA2: sem conexão, "Conectar Google Agenda" tem área de toque e sai do app', async ({
  page,
}) => {
  await abrirHoje(page, 390, 'DESCONECTADA');
  await page.route('**/api/conta/agenda/conectar', (rota) =>
    rota.fulfill({ body: 'Google simulado' }),
  );
  const conectar = painel(page).getByRole('link', { name: 'Conectar Google Agenda' });
  expect((await conectar.boundingBox())!.height).toBeGreaterThanOrEqual(44);

  await conectar.click();

  await expect(page).toHaveURL(/\/api\/conta\/agenda\/conectar$/);
});

test('CA3: no celular, o "+" abre o evento sem sair de Hoje, e o painel é atualizado', async ({
  page,
}) => {
  await abrirHoje(page, 390, 'CONECTADA', []);
  await expect(painel(page)).toContainText('Nenhum evento hoje');
  await page.route('**/api/agenda/eventos', (rota) =>
    rota.fulfill({ status: 201, json: EVENTOS[0] }),
  );
  await page.route('**/api/agenda/eventos?*', (rota) =>
    rota.fulfill({ json: { eventos: EVENTOS } }),
  );

  await page.locator('button[appBotaoAdicionar]').click();
  await page.getByRole('button', { name: /^Evento/ }).click();
  await page.getByRole('textbox', { name: 'Título' }).fill('Dentista');
  await page.getByRole('button', { name: 'Salvar' }).click();

  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(painel(page)).toContainText('1 evento');
  await expect(page).toHaveURL(/\/$/);
});
