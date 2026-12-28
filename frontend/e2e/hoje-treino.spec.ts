import { Page, expect, test } from '@playwright/test';
import type { Hoje, Treino } from '../src/app/areas/treino/dados/sessao-de-treino';
import { FICHA_DE_HOJE, treino } from '../src/app/areas/treino/dados/testes/sessao';
import { abrirTreinoDoDia } from './api-do-treino-do-dia';
import { CELULAR, COMPUTADOR } from './api-de-treino';

const LONGO = `Supino ${'semquebra'.repeat(12)}`;

/** A API simulada do treino, aberta em Hoje. */
async function abrirHoje(page: Page, tela = CELULAR, hoje?: Hoje) {
  const estado = await abrirTreinoDoDia(page, { tela, hoje });
  await page.goto('/');
  return estado;
}

const painel = (page: Page) => page.getByRole('region', { name: 'Treino de hoje' });

test('CA2: "Iniciar treino", pelo teclado, abre o Treino com a sessão em andamento', async ({
  page,
}) => {
  const estado = await abrirHoje(page);
  const iniciar = painel(page).getByRole('button', { name: 'Iniciar treino' });
  expect((await iniciar.boundingBox())!.height).toBeGreaterThanOrEqual(44);

  await iniciar.focus();
  await page.keyboard.press('Enter');

  await expect(page).toHaveURL(/\/treino$/);
  await expect(page.getByRole('button', { name: 'Descartar treino' })).toBeVisible();
  expect(estado.hoje.treinos).toHaveLength(1);
});

for (const tela of [
  { width: 320, height: 700 },
  CELULAR,
  { width: 1100, height: 900 },
  COMPUTADOR,
]) {
  test(`em ${tela.width} px, nomes longos quebram dentro do painel`, async ({ page }) => {
    const ficha = {
      ...FICHA_DE_HOJE,
      nome: LONGO,
      descricao: LONGO,
      exercicios: [{ ...FICHA_DE_HOJE.exercicios[0], nome: LONGO }],
    };
    await abrirHoje(page, tela, { dia: '2026-12-27', ficha, treinos: [] });
    const linha = painel(page).getByRole('listitem');
    await expect(linha).toBeVisible();

    const limite = (await painel(page).boundingBox())!;
    for (const alvo of [linha, painel(page).getByText(LONGO).first()]) {
      const caixa = (await alvo.boundingBox())!;
      expect(caixa.x + caixa.width).toBeLessThanOrEqual(limite.x + limite.width);
    }
    const sobra = await page.evaluate(
      () => document.documentElement.scrollWidth - window.innerWidth,
    );
    expect(sobra).toBeLessThanOrEqual(0);
  });
}

const feito = (t: Treino): Treino => ({
  ...t,
  exercicios: t.exercicios.map((e, i) => ({ ...e, feito: i === 0 })),
});

for (const [estado, dados, acao] of [
  ['em andamento', feito(treino()), 'Continuar treino'],
  [
    'concluído',
    feito(treino({ fim: '2026-12-28T02:48:00Z', duracaoSegundos: 2880 })),
    'Ver treino',
  ],
] as const) {
  test(`CA3: ${estado}, o link fica no pé do painel e leva ao Treino`, async ({ page }) => {
    await abrirHoje(page, COMPUTADOR, {
      dia: '2026-12-27',
      ficha: FICHA_DE_HOJE,
      treinos: [dados],
    });
    const link = painel(page).getByRole('link', { name: acao });
    await expect(link).toBeVisible();

    const limite = (await painel(page).boundingBox())!;
    const caixa = (await link.boundingBox())!;
    expect(limite.y + limite.height - (caixa.y + caixa.height)).toBeLessThanOrEqual(26);
    expect(caixa.height).toBeGreaterThanOrEqual(44);
    await link.click();

    await expect(page).toHaveURL(/\/treino$/);
  });
}

/** Palavras dos nomes que o navegador partiu em mais de uma linha. */
const partidas = (page: Page) =>
  painel(page)
    .locator('.rotulo-da-linha')
    .evaluateAll((rotulos) =>
      rotulos.flatMap((rotulo) => {
        const texto = rotulo.firstChild as Text;
        return [...texto.data.matchAll(/\S+/g)]
          .filter(({ 0: palavra, index }) => {
            const trecho = document.createRange();
            trecho.setStart(texto, index);
            trecho.setEnd(texto, index + palavra.length);
            return trecho.getClientRects().length > 1;
          })
          .map(([palavra]) => palavra);
      }),
    );

for (const width of [320, 390, 900, 1100, 1150, 1200, 1360]) {
  test(`CA1: em ${width} px nenhum nome de exercício parte no meio da palavra`, async ({
    page,
  }) => {
    const nomes = ['Mergulho no banco', 'Desenvolvimento', 'Agachamento livre'];
    const exercicios = nomes.map((nome) => ({
      ...FICHA_DE_HOJE.exercicios[2],
      nome,
    }));
    const ficha = { ...FICHA_DE_HOJE, exercicios };
    await abrirHoje(page, { width, height: 900 }, { dia: '2026-12-27', ficha, treinos: [] });
    await expect(painel(page).getByRole('listitem')).toHaveCount(3);

    expect(await partidas(page)).toEqual([]);
  });
}
