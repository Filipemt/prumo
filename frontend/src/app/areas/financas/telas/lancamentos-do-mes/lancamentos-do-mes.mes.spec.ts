import { DEZEMBRO, DOIS_DIAS, abrirLista } from '../../testes/lista';
import { URL_DO_RESUMO } from '../../dados/testes/resumo';
import { textoDe } from '../../../../testes/texto';

describe('Finanças: o mês da lista', () => {
  afterEach(() => sessionStorage.clear());

  for (const [caso, url] of [
    ['sem mês', '/financas/lancamentos'],
    ['com mês mal formado', '/financas/lancamentos?mes=2026-13'],
    ['com mês anterior a 1900', '/financas/lancamentos?mes=0000-01'],
  ]) {
    for (const [aparelho, relogio] of [
      ['um mês atrasado', new Date('2026-11-15T12:00:00Z')],
      ['um mês adiantado', new Date('2027-01-15T12:00:00Z')],
    ] as const) {
      it(`endereço ${caso}, aparelho ${aparelho}: o mês atual é o da API`, async () => {
        const f = await abrirLista(url, relogio);
        expect(f.titulo()).toBe('Lançamentos');
        expect(f.tela().querySelector('app-carregando-lancamentos')).not.toBeNull();

        await f.responderResumo();
        const [consulta] = await f.responder(DOIS_DIAS);

        expect(consulta).toContain('mes=2026-12');
        expect(f.app.router.url).toBe(DEZEMBRO);
        expect(f.titulo()).toBe('Dezembro 2026');
      });
    }
  }

  it('sem mês no endereço, a falha do resumo mostra o erro, e tentar de novo resolve', async () => {
    const f = await abrirLista('/financas/lancamentos');
    (await f.app.chamada(URL_DO_RESUMO)).flush(null, { status: 500, statusText: 'Falha' });
    await f.app.assentar();
    expect(f.tela().querySelector('app-estado-de-erro')).not.toBeNull();

    await f.acionar(f.botao('Tentar de novo')!);
    await f.responderResumo();
    await f.responder(DOIS_DIAS);

    expect(f.linhas()).toHaveLength(3);
  });

  for (const [aparelho, relogio] of [
    ['um mês atrasado', new Date('2026-11-15T12:00:00Z')],
    ['um mês adiantado', new Date('2027-01-15T12:00:00Z')],
  ] as const) {
    it(`aparelho ${aparelho}: o mês do endereço vale, e não é recusado`, async () => {
      const f = await abrirLista(DEZEMBRO, relogio);

      const [consulta] = await f.responder(DOIS_DIAS);

      expect(consulta).toContain('mes=2026-12');
      expect(f.app.router.url).toBe(DEZEMBRO);
      expect(f.linhas()).toHaveLength(3);
    });
  }

  it('mês que a API diz ser futuro sai do endereço e dá lugar ao atual', async () => {
    const f = await abrirLista('/financas/lancamentos?mes=2027-01');

    await f.responder([]);
    expect(f.texto()).not.toContain('Nenhum');
    await f.responderResumo();
    await f.responder(DOIS_DIAS);

    expect(f.app.router.url).toBe(DEZEMBRO);
    expect(f.linhas()).toHaveLength(3);
  });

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

    f.app.abrir(DEZEMBRO);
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

    f.app.abrir(DEZEMBRO);
    await f.app.assentar();

    expect(f.linhas()).toHaveLength(0);
    expect(f.tela().querySelector('app-carregando-lancamentos')).not.toBeNull();
  });
});
