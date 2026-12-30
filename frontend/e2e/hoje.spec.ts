import { Locator, Page, expect, test } from '@playwright/test';
import { simularSessao } from './sessao-simulada';

const CELULAR = { width: 390, height: 844 };
const COMPUTADOR = { width: 1360, height: 900 };
const TITULOS = ['Agenda', 'Tarefas', 'Treino de hoje', 'Dinheiro'];

async function abrirHoje(page: Page, tela = CELULAR): Promise<void> {
  await page.setViewportSize(tela);
  await simularSessao(page, true);
  await page.goto('/');
}

const painel = (page: Page, titulo: string) => page.getByRole('region', { name: titulo });

async function caixas(page: Page) {
  return Promise.all(
    TITULOS.map(async (titulo) => {
      const alvo: Locator = painel(page, titulo);
      await expect(alvo).toBeVisible();
      return (await alvo.boundingBox())!;
    }),
  );
}

test.describe('com o aparelho em Tóquio', () => {
  test.use({ timezoneId: 'Asia/Tokyo', locale: 'en-US' });

  test('CA2: data e saudação seguem o fuso do aparelho', async ({ page }) => {
    // 23h59 de 22/12 em São Paulo; em Tóquio já são 11h59 de 23/12.
    await page.clock.setFixedTime(new Date('2026-12-23T02:59:00Z'));

    await abrirHoje(page);

    await expect(page.getByText('quarta-feira, 23 de dezembro')).toBeVisible();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Bom dia, Usuário.');
  });
});

test.describe('com o aparelho em Nova York', () => {
  test.use({ timezoneId: 'America/New_York', locale: 'en-US' });

  test('CA2: às 00h30 do dia 30 em São Paulo, ainda é dia 29 para quem está lá', async ({
    page,
  }) => {
    await page.clock.setFixedTime(new Date('2026-12-30T03:30:00Z'));

    await abrirHoje(page);

    await expect(page.getByText('terça-feira, 29 de dezembro')).toBeVisible();
    await expect(page.getByText('quarta-feira, 30 de dezembro')).toHaveCount(0);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Boa noite, Usuário.');
  });
});

test('CA6: em 390 px os painéis ficam empilhados, na ordem do design', async ({ page }) => {
  await abrirHoje(page);

  const [agenda, tarefas, treino, dinheiro] = await caixas(page);

  for (const caixa of [agenda, tarefas, treino, dinheiro]) {
    expect(caixa.x).toBe(16);
    expect(caixa.width).toBe(358);
  }
  expect(tarefas.y).toBe(agenda.y + agenda.height + 16);
  expect(treino.y).toBe(tarefas.y + tarefas.height + 16);
  expect(dinheiro.y).toBe(treino.y + treino.height + 16);
});

test('CA6: em 1360 px a Agenda ocupa a esquerda e Tarefas fica sobre Treino e Dinheiro', async ({
  page,
}) => {
  await abrirHoje(page, COMPUTADOR);

  const [agenda, tarefas, treino, dinheiro] = await caixas(page);

  expect(agenda.x).toBe(272);
  expect(Math.round(agenda.width)).toBe(440);
  expect(tarefas.x).toBeCloseTo(agenda.x + agenda.width + 20, 0);
  expect(tarefas.y).toBe(agenda.y);
  expect(treino.x).toBeCloseTo(tarefas.x, 0);
  expect(treino.y).toBeCloseTo(tarefas.y + tarefas.height + 20, 0);
  expect(dinheiro.y).toBe(treino.y);
  expect(dinheiro.x).toBeCloseTo(treino.x + treino.width + 20, 0);
  expect(dinheiro.x + dinheiro.width).toBeCloseTo(1320, 0);
  expect(agenda.y + agenda.height).toBeCloseTo(dinheiro.y + dinheiro.height, 0);
  expect(agenda.y + agenda.height).toBeCloseTo(864, 0);
});

test('CA5: no celular, "Ver tarefas" no pé do painel leva a Tarefas', async ({ page }) => {
  await abrirHoje(page);

  await page.getByRole('link', { name: 'Ver tarefas' }).click();

  await expect(page).toHaveURL(/\/tarefas$/);
});

test('CA5: o acesso a Tarefas funciona pelo teclado', async ({ page }) => {
  await abrirHoje(page);
  const acesso = page.getByRole('link', { name: 'Ver tarefas' });

  await acesso.focus();
  await page.keyboard.press('Enter');

  await expect(page).toHaveURL(/\/tarefas$/);
});

test('CA3: no computador não há ação nos painéis', async ({ page }) => {
  await abrirHoje(page, COMPUTADOR);
  await expect(painel(page, 'Tarefas')).toBeVisible();

  await expect(page.getByRole('link', { name: 'Ver tarefas' })).toBeHidden();
});

for (const [tela, margem] of [
  [CELULAR, '18px'],
  [COMPUTADOR, '24px'],
] as const) {
  test(`CA6: em ${tela.width} px os painéis têm a margem interna do design`, async ({ page }) => {
    await abrirHoje(page, tela);

    for (const titulo of TITULOS) {
      await expect(painel(page, titulo)).toHaveCSS('padding', margem);
    }
  });
}

/**
 * Simula a falha de um painel pelo depurador do servidor de desenvolvimento (`window.ng`). Cada
 * toque em "Tentar de novo" fica contado em `window.tentativas`.
 */
async function simularFalha(page: Page, indice: number): Promise<void> {
  await page.evaluate((i) => {
    const janela = window as unknown as {
      tentativas: number;
      ng: { getComponent(alvo: Element): { paineis: { estado: { set(v: unknown): void } }[] } };
    };
    janela.tentativas = 0;
    janela.ng.getComponent(document.querySelector('app-hoje')!).paineis[i].estado.set({
      tentarDeNovo: () => janela.tentativas++,
    });
  }, indice);
}

test('CA4: no celular, o link do painel Tarefas não cobre o "Tentar de novo"', async ({ page }) => {
  await abrirHoje(page);
  await expect(painel(page, 'Tarefas')).toBeVisible();
  await simularFalha(page, 1);
  const repetir = painel(page, 'Tarefas').getByRole('button', { name: 'Tentar de novo' });

  await repetir.click({ timeout: 3000 });

  expect(await page.evaluate(() => (window as unknown as { tentativas: number }).tentativas)).toBe(
    1,
  );
  await expect(page).toHaveURL(/\/$/);
});

for (const tela of [CELULAR, { width: 844, height: 390 }]) {
  test(`em ${tela.width}x${tela.height}, o foco por Tab nunca fica atrás da barra inferior`, async ({
    page,
  }) => {
    await abrirHoje(page, tela);
    await expect(painel(page, 'Tarefas')).toBeVisible();
    for (const indice of [0, 1, 2]) {
      await simularFalha(page, indice);
    }
    const barra = (await page.locator('app-barra-inferior').boundingBox())!;

    for (const titulo of ['Agenda', 'Tarefas', 'Treino de hoje']) {
      const botao = painel(page, titulo).getByRole('button', { name: 'Tentar de novo' });
      for (let passo = 0; passo < 20; passo++) {
        if (await botao.evaluate((alvo) => alvo === document.activeElement)) break;
        await page.keyboard.press('Tab');
      }
      await expect(botao).toBeFocused();
      const caixa = (await botao.boundingBox())!;
      expect(caixa.y + caixa.height).toBeLessThanOrEqual(barra.y);
    }
  });
}
