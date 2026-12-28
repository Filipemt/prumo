import { abrirTreinoDoDia } from '../../testes/treino-do-dia';

describe('Treino', () => {
  it('CA1: na tela Treino, "Fichas" leva à semana e às fichas', async () => {
    const t = await abrirTreinoDoDia();
    await t.carregar();

    await t.acionar(t.botao('Fichas'));

    expect(t.app.router.url).toBe('/treino/fichas');
  });
});
