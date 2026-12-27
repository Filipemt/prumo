import { abrirLista, DEZEMBRO } from '../testes/lista';
import { gasto, URL_DO_RESUMO } from '../testes/resumo';
import { textoDe } from '../testes/texto';

const FALHA = { status: 500, statusText: 'Internal Server Error' };
const RECUSA = { status: 400, statusText: 'Bad Request' };

/** Ajustes herdados da PRUMO-18 (comentário 10021). */
describe('Finanças: a lista do mês, ajustes herdados', () => {
  afterEach(() => sessionStorage.clear());

  for (const [caso, status] of [
    ['500', 500],
    ['rede', 0],
  ] as const) {
    it(`10021.1: se a confirmação do mês vazio falha por ${caso}, o mês não é trocado`, async () => {
      const f = await abrirLista('/financas/lancamentos?mes=2026-11');
      for (const pedido of await f.pedidos()) {
        pedido.flush({ itens: [], totalItens: 0, totalPaginas: 0 });
      }

      (await f.app.chamada(`${URL_DO_RESUMO}?mes=2026-11`)).flush(null, {
        status,
        statusText: 'Falha',
      });
      await f.app.assentar();

      expect(f.app.router.url).toBe('/financas/lancamentos?mes=2026-11');
      expect(textoDe(f.tela().querySelector('app-estado-vazio h2'))).toBe(
        'Nenhum lançamento em novembro',
      );
    });
  }

  it('10021.2: abrir a lista sem mês não deixa uma entrada a mais no histórico', async () => {
    const f = await abrirLista('/financas/lancamentos');
    const antes = history.length;

    await f.responderResumo();

    expect(f.app.router.url).toBe(DEZEMBRO);
    expect(history.length).toBe(antes);
  });

  it('10021.3: se a API recusa o mês atual que ela informou, há uma troca só e depois o erro', async () => {
    const f = await abrirLista(DEZEMBRO);
    const listaVazia = async () => {
      for (const pedido of await f.pedidos()) {
        pedido.flush({ itens: [], totalItens: 0, totalPaginas: 0 });
      }
    };
    const recusar = async () => {
      (await f.app.chamada(`${URL_DO_RESUMO}?mes=2026-12`)).flush(null, RECUSA);
      await f.app.assentar();
    };
    await listaVazia();
    await recusar();
    // A primeira recusa leva ao mês atual, perguntado à API.
    await f.responderResumo();
    await listaVazia();
    await recusar();

    expect(f.tela().querySelector('app-estado-de-erro')).not.toBeNull();
    expect(f.texto()).not.toContain('Nenhum');
    expect(f.app.http.match(() => true)).toHaveLength(0);
  });

  it('10021.4: excluído o último do mês, a linha sai sem esperar o resumo', async () => {
    const f = await abrirLista(DEZEMBRO);
    await f.responder([gasto(2, 5, 'Café')]);
    await f.acionar(f.linhas()[0].querySelector('button')!);
    await f.responderCategorias();
    const botao = (rotulo: string) =>
      [...f.dialogo()!.querySelectorAll('button')].find((b) => textoDe(b) === rotulo)!;
    await f.acionar(botao('Excluir lançamento'));
    await f.acionar(botao('Excluir'));
    (await f.app.chamada('/api/financas/lancamentos/2')).flush({});
    await f.app.assentar();

    for (const pedido of await f.pedidos()) {
      pedido.flush({ itens: [], totalItens: 0, totalPaginas: 0 });
    }
    await f.app.assentar();

    // O resumo, que confirma o mês, ainda não respondeu: nem a linha, nem "Nenhum".
    expect(f.linhas()).toHaveLength(0);
    expect(f.tela().querySelector('app-carregando-lancamentos')).not.toBeNull();
    expect(f.texto()).not.toContain('Nenhum');
    (await f.app.chamada(`${URL_DO_RESUMO}?mes=2026-12`)).flush(null, FALHA);
    await f.app.assentar();
    expect(f.tela().querySelector('app-estado-vazio')).not.toBeNull();
    expect(document.activeElement).toBe(f.tela().querySelector('h1'));
  });
});
