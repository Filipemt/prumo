import { DOIS_DIAS, abrirLista } from '../testes/lista';
import { textoDe } from '../testes/texto';

describe('Finanças: o mês da lista', () => {
  afterEach(() => sessionStorage.clear());

  for (const [caso, url] of [
    ['mal formado', '/financas/lancamentos?mes=2026-13'],
    ['futuro', '/financas/lancamentos?mes=2027-01'],
    ['anterior a 1900', '/financas/lancamentos?mes=0000-01'],
  ]) {
    it(`mês ${caso} no endereço dá lugar ao atual`, async () => {
      const f = await abrirLista(url);

      const [consulta] = await f.responder(DOIS_DIAS);

      expect(consulta).toContain('mes=2026-12');
      expect(f.app.router.url).toBe('/financas/lancamentos');
    });
  }

  it('CA5: o mês vem do endereço, e "Voltar a Finanças" leva ao mesmo mês', async () => {
    const f = await abrirLista('/financas/lancamentos?mes=2026-11');

    const [consulta] = await f.responder([]);

    expect(consulta).toContain('mes=2026-11');
    expect(f.titulo()).toBe('Novembro 2026');
    const voltar = f.tela().querySelector('a')!;
    expect(textoDe(voltar)).toBe('Voltar a Finanças');
    expect(voltar.getAttribute('href')).toBe('/financas?mes=2026-11');
  });

  it('a resposta atrasada de outro mês não aparece', async () => {
    const f = await abrirLista('/financas/lancamentos?mes=2026-11');
    const [atrasado] = await f.pedidos();

    f.app.abrir('/financas/lancamentos');
    await f.app.assentar();
    await f.responder(DOIS_DIAS);

    expect(atrasado.cancelled).toBe(true);
    expect(f.titulo()).toBe('Dezembro 2026');
    expect(f.linhas()).toHaveLength(3);
  });

  it('de volta a um mês, espera a leitura nova em vez de mostrar a antiga', async () => {
    const f = await abrirLista();
    await f.responder(DOIS_DIAS);
    f.app.abrir('/financas/lancamentos?mes=2026-11');
    await f.app.assentar();
    await f.pedidos();

    f.app.abrir('/financas/lancamentos');
    await f.app.assentar();

    expect(f.linhas()).toHaveLength(0);
    expect(f.tela().querySelector('app-carregando-lancamentos')).not.toBeNull();
  });
});
