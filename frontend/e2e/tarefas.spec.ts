import { Locator, Page, expect, test } from '@playwright/test';
import { CELULAR, COMPUTADOR, abrirTarefas } from './api-de-tarefas';

const secao = (page: Page, nome: 'Diárias' | 'Avulsas') => page.getByRole('region', { name: nome });
const titulos = (onde: Locator) => onde.locator('li .titulo');
const alca = (page: Page, titulo: string) =>
  page.getByRole('button', { name: new RegExp(`^Mover “${titulo}”`) });

const meio = async (alvo: Locator) => {
  const caixa = (await alvo.boundingBox())!;
  return { x: caixa.x + caixa.width / 2, y: caixa.y + caixa.height / 2 };
};

test('CA2 e CA3: Enter cria no fim da seção, com o prazo informado, e o campo segue com o foco', async ({
  page,
}) => {
  const estado = await abrirTarefas(page);
  const campo = page.getByRole('textbox', { name: 'Nova tarefa avulsa' });
  await secao(page, 'Avulsas').getByLabel('Prazo (opcional)').fill('2026-12-30');

  await campo.fill('Ligar para o dentista');
  await campo.press('Enter');
  await expect(titulos(secao(page, 'Avulsas')).last()).toHaveText('Ligar para o dentista');
  await expect(campo).toHaveValue('');
  await expect(campo).toBeFocused();
  await expect(campo).toBeInViewport();
  await campo.fill('Outra');
  await campo.press('Enter');
  await expect(titulos(secao(page, 'Avulsas'))).toHaveCount(4);

  expect(estado.avulsas.slice(2).map((t) => t.prazo)).toEqual(['2026-12-30', null]);
});

test('CA4: tocar no título marca, e a ordem não muda', async ({ page }) => {
  await abrirTarefas(page);

  await page.getByText('Alongar', { exact: true }).click();

  await expect(page.getByRole('checkbox', { name: 'Alongar' })).toBeChecked();
  await expect(titulos(secao(page, 'Diárias'))).toHaveText([
    'Beber água',
    'Alongar',
    'Ler 10 páginas',
  ]);
});

for (const tela of [CELULAR, COMPUTADOR]) {
  test(`CA7: arrastar com o mouse em ${tela.width} px grava a ordem e ela volta igual`, async ({
    page,
  }) => {
    const estado = await abrirTarefas(page, { tela });
    const de = await meio(alca(page, 'Beber água'));
    const ate = await meio(alca(page, 'Ler 10 páginas'));

    await page.mouse.move(de.x, de.y);
    await page.mouse.down();
    await page.mouse.move(de.x, ate.y + 10, { steps: 8 });
    await expect(titulos(secao(page, 'Diárias')).last()).toHaveText('Beber água');
    await page.mouse.up();

    await expect.poll(() => estado.diarias.map((t) => t.id)).toEqual([2, 3, 1]);
    await page.reload();
    await expect(titulos(secao(page, 'Diárias'))).toHaveText([
      'Alongar',
      'Ler 10 páginas',
      'Beber água',
    ]);
  });
}

test('CA7: Esc durante o arraste desfaz sem gravar', async ({ page }) => {
  const estado = await abrirTarefas(page);
  const de = await meio(alca(page, 'Beber água'));

  await page.mouse.move(de.x, de.y);
  await page.mouse.down();
  await page.mouse.move(de.x, de.y + 120, { steps: 8 });
  await page.keyboard.press('Escape');
  await page.mouse.up();

  await expect(titulos(secao(page, 'Diárias')).first()).toHaveText('Beber água');
  expect(estado.diarias.map((t) => t.id)).toEqual([1, 2, 3]);
});

test.describe('no toque', () => {
  test.use({ hasTouch: true, isMobile: true });

  test('CA7: arrastar pela alça reordena sem rolar a página', async ({ page }) => {
    const estado = await abrirTarefas(page, { tela: { width: 390, height: 560 } });
    const de = await meio(alca(page, 'Beber água'));
    const ate = await meio(alca(page, 'Alongar'));
    const toque = await page.context().newCDPSession(page);
    const tocar = (type: string, y?: number) =>
      toque.send('Input.dispatchTouchEvent', {
        type: type as 'touchStart',
        touchPoints: y === undefined ? [] : [{ x: de.x, y }],
      });

    await tocar('touchStart', de.y);
    await tocar('touchMove', de.y + 20);
    await expect(titulos(secao(page, 'Diárias')).first()).toHaveText('Beber água');
    for (let passo = 1; passo <= 6; passo++) {
      await tocar('touchMove', de.y + ((ate.y - de.y + 10) * passo) / 6);
    }
    await tocar('touchEnd');

    await expect.poll(() => estado.diarias.map((t) => t.id)).toEqual([2, 1, 3]);
    expect(await page.evaluate(() => scrollY)).toBe(0);
  });
});

test('CA6 e CA5: a folha edita, pede confirmação para remover e devolve o foco', async ({
  page,
}) => {
  await abrirTarefas(page);
  await page.getByRole('button', { name: 'Editar “Alongar”' }).click();
  await expect(page.getByRole('textbox', { name: 'Título' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Editar “Alongar”' })).toBeFocused();

  await page.getByRole('button', { name: 'Editar “Alongar”' }).click();
  await page.getByRole('button', { name: 'Remover tarefa' }).click();
  await page.getByRole('button', { name: 'Remover', exact: true }).click();

  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(titulos(secao(page, 'Diárias'))).toHaveCount(2);
  await expect(page.getByRole('textbox', { name: 'Nova tarefa diária' })).toBeFocused();
});

test('CA8: o menu lateral leva a Tarefas; no celular, "Ver tarefas" e a volta a Hoje', async ({
  page,
}) => {
  await abrirTarefas(page, { tela: COMPUTADOR });
  await page.goto('/');
  await page.locator('app-menu-lateral').getByRole('link', { name: 'Tarefas' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Tarefas' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Voltar a Hoje' })).toBeHidden();

  await page.setViewportSize(CELULAR);
  await page.getByRole('link', { name: 'Voltar a Hoje' }).click();
  await page.getByRole('link', { name: 'Ver tarefas' }).click();
  await expect(page).toHaveURL(/\/tarefas$/);
});

const LONGO =
  'Separar os documentos do imposto de renda, incluindo informes, recibos, comprovantes e notas';
const SEM_ESPACO = 'Devolverolivrodabibliotecacentralantesdorecesso'.repeat(4);
const LONGAS = {
  dia: '2026-12-27',
  diarias: [{ id: 1, tipo: 'DIARIA' as const, titulo: LONGO, prazo: null, concluida: true }],
  avulsas: [
    { id: 2, tipo: 'AVULSA' as const, titulo: SEM_ESPACO, prazo: '2026-12-27', concluida: false },
  ],
};

for (const largura of [320, 390, 899, 900, 1360]) {
  for (const tema of ['light', 'dark'] as const) {
    test(`CA10: ${largura} px, tema ${tema}, títulos longos não saem da tela`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: tema });
      await abrirTarefas(page, { tela: { width: largura, height: 800 }, tarefas: LONGAS });
      await expect(titulos(page.locator('app-tarefas'))).toHaveCount(2);

      const fora = () =>
        page.evaluate(() => {
          const sobra = document.documentElement.scrollWidth - innerWidth;
          const cortados = [...document.querySelectorAll('app-tarefas li, app-tarefas li *')]
            .filter((no) => !no.closest('.alca'))
            .filter((no) => {
              const { left, right, width } = no.getBoundingClientRect();
              return width > 0 && (left < 0 || right > innerWidth);
            }).length;
          return { sobra, cortados };
        });
      expect(await fora()).toEqual({ sobra: 0, cortados: 0 });
      // O título inteiro fica à vista, sem reticências nem corte.
      for (const titulo of await titulos(page.locator('app-tarefas')).all()) {
        expect(await titulo.evaluate((no) => no.scrollWidth - no.clientWidth)).toBeLessThanOrEqual(
          0,
        );
      }
    });
  }
}

test('área de toque: alça, marcação, editar e campos têm 44 px', async ({ page }) => {
  await abrirTarefas(page);
  const alvos = page.locator(
    'app-tarefas li .alca, app-tarefas li .marcar, app-tarefas li .editar, app-campo-rapido .caixa, app-campo-rapido .prazo, app-tarefas .topo a',
  );
  await expect(alvos.first()).toBeVisible();

  for (const alvo of await alvos.all()) {
    const caixa = (await alvo.boundingBox())!;
    expect(Math.min(caixa.width, caixa.height)).toBeGreaterThanOrEqual(44);
  }
});
