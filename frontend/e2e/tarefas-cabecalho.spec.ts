import { expect, test } from '@playwright/test';
import { dataPorExtenso } from '../src/app/areas/hoje/telas/hoje/data-e-saudacao';
import { abrirTarefas } from './api-de-tarefas';

/** Todos os dias de um ano: cobre a data mais longa, qualquer que seja ela. */
const DATAS = Array.from({ length: 365 }, (_, dia) =>
  dataPorExtenso(new Date(Date.UTC(2027, 0, 1 + dia, 12))),
);

for (const largura of [320, 360, 375, 390]) {
  for (const tema of ['light', 'dark'] as const) {
    test(`CA10: ${largura} px, tema ${tema}, nenhuma data cruza o botão da conta`, async ({
      page,
    }) => {
      await page.emulateMedia({ colorScheme: tema });
      await abrirTarefas(page, { tela: { width: largura, height: 640 } });
      await expect(page.getByRole('checkbox').first()).toBeVisible();
      await page.evaluate(() => document.fonts.ready);

      const cruzam = await page.evaluate((datas) => {
        const rotulo = document.querySelector('app-tarefas app-cabecalho-de-tela .rotulo')!;
        const conta = document.querySelector('.conta-no-topo button')!.getBoundingClientRect();
        return datas.filter((data) => {
          rotulo.textContent = data;
          const texto = document.createRange();
          texto.selectNodeContents(rotulo);
          return [...texto.getClientRects()].some(
            (linha) =>
              linha.left < conta.right &&
              linha.right > conta.left &&
              linha.top < conta.bottom &&
              linha.bottom > conta.top,
          );
        });
      }, DATAS);

      expect(cruzam).toEqual([]);
    });
  }
}
