import { abrirTreino } from '../../testes/tela';

describe('Treino', () => {
  it('CA1: na tela Treino, "Fichas" leva à semana e às fichas', async () => {
    const t = await abrirTreino('/treino');

    await t.acionar(t.botao('Fichas'));

    expect(t.app.router.url).toBe('/treino/fichas');
  });
});
