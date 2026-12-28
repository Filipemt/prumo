import { expect, test } from '@playwright/test';
import { CELULAR, COMPUTADOR, abrirFinancas } from './api-de-lancamentos';

for (const tela of [CELULAR, COMPUTADOR]) {
  test(`10021.5: em ${tela.width} px, "Ver todos" fica no fim do painel, à esquerda`, async ({
    page,
  }) => {
    await abrirFinancas(page, { tela });
    const painel = (await page.locator('section.lancamentos').boundingBox())!;
    const lista = (await page.locator('section.lancamentos ul').boundingBox())!;
    const link = page.getByRole('link', { name: 'Ver todos' });
    // A área de toque passa do texto; é o texto que o board posiciona.
    const texto = await link.evaluate((no) => {
      const trecho = document.createRange();
      trecho.selectNodeContents(no);
      return trecho.getBoundingClientRect().toJSON() as { x: number; y: number; height: number };
    });

    expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    expect(texto.x).toBeCloseTo(lista.x, 0);
    const vao = texto.y - (lista.y + lista.height);
    expect(vao).toBeGreaterThanOrEqual(14);
    expect(vao).toBeLessThanOrEqual(18);
    if (tela === CELULAR) {
      const sobra = painel.y + painel.height - (texto.y + texto.height);
      expect(sobra).toBeGreaterThanOrEqual(16);
      expect(sobra).toBeLessThanOrEqual(22);
    }
  });
}
