import { RESUMO, URL_DO_RESUMO, gasto, lancamento } from '../testes/resumo';
import { URL_DOS_LANCAMENTOS, abrirComLancamentos } from '../testes/formulario';

const FEIRA = gasto(41, 1234.5, 'Feira de exemplo', 'Mercado');
const APLICACAO = lancamento(39, 'INVESTIMENTO', 500, -500, 'Aplicação', '2026-12-19');
const ULTIMOS = [FEIRA, APLICACAO];

describe('Finanças: editar e excluir', () => {
  afterEach(() => sessionStorage.clear());

  for (const [item, tipo, valor] of [
    [FEIRA, 'GASTO', '1.234,50'],
    [APLICACAO, 'INVESTIMENTO', '500,00'],
    [lancamento(38, 'RECEITA', 10, 10), 'RECEITA', '10,00'],
    [lancamento(37, 'RESGATE', 0.5, 0.5), 'RESGATE', '0,50'],
  ] as const) {
    it(`CA8: tocar em um lançamento (${tipo}) abre o formulário preenchido`, async () => {
      const f = await abrirComLancamentos({ ultimos: [item] });

      await f.editar();

      expect(f.dialogo()!.querySelector('h2')!.textContent!.trim()).toBe('Editar lançamento');
      expect(f.campo('tipo').value).toBe(tipo);
      expect(f.campo('valor').value).toBe(valor);
      expect(f.campo('descricao').value).toBe(item.descricao);
      expect(f.campo('data').value).toBe(item.data);
    });
  }

  it('CA8: a linha de ajuste não é acionável', async () => {
    const f = await abrirComLancamentos({
      ultimos: [lancamento(1, 'AJUSTE_SALDO', -12, -12), lancamento(2, 'AJUSTE_INVESTIDO', 30, 0)],
    });

    expect(f.tela().querySelectorAll('li[appLinhaDeLancamento]')).toHaveLength(2);
    expect(f.tela().querySelector('li[appLinhaDeLancamento] button')).toBeNull();
  });

  it('CA8: dá para mudar tudo, inclusive o tipo, e o PUT leva a data', async () => {
    const f = await abrirComLancamentos({ ultimos: ULTIMOS });
    await f.editar(1);
    await f.preencher({ tipo: 'GASTO' });
    await f.preencher({ valor: '20,05', categoriaId: '8', descricao: '', data: '2026-10-01' });

    await f.salvar();

    const [envio] = f.escritas();
    expect(envio.request.method).toBe('PUT');
    expect(envio.request.url).toBe(`${URL_DOS_LANCAMENTOS}/39`);
    expect(envio.request.body).toEqual({
      tipo: 'GASTO',
      valor: 20.05,
      categoriaId: 8,
      descricao: '',
      data: '2026-10-01',
    });
    envio.flush({});
    await f.app.assentar();
    expect(f.dialogo()).toBeNull();
    expect(f.app.http.match((p) => p.url === URL_DO_RESUMO)).toHaveLength(1);
  });

  it('CA8: o gasto editado mantém a categoria escolhida', async () => {
    const f = await abrirComLancamentos({ ultimos: ULTIMOS });

    await f.editar(0);

    expect(f.campo('categoriaId').value).toBe('1');
  });

  it('CA9: excluir pede confirmação antes de qualquer pedido; "Voltar" desiste', async () => {
    const f = await abrirComLancamentos({ ultimos: ULTIMOS });
    await f.editar(0);
    await f.preencher({ descricao: 'Mudada' });

    await f.acionar(f.botaoDe('Excluir lançamento'));
    expect(f.dialogo()!.querySelector('h2')!.textContent!.trim()).toBe('Excluir lançamento?');
    expect(f.escritas()).toHaveLength(0);
    await f.acionar(f.botaoDe('Voltar'));

    expect(f.campo('descricao').value).toBe('Mudada');
    expect(f.escritas()).toHaveLength(0);
  });

  it('CA9: confirmada, a exclusão tira o lançamento da lista e atualiza os valores', async () => {
    const f = await abrirComLancamentos({ ultimos: ULTIMOS });
    await f.editar(0);
    await f.acionar(f.botaoDe('Excluir lançamento'));

    await f.acionar(f.botaoDe('Excluir'));
    await f.acionar(f.botaoDe('Excluindo…'));
    const envios = f.escritas();
    expect(envios).toHaveLength(1);
    expect(envios[0].request.method).toBe('DELETE');
    expect(envios[0].request.url).toBe(`${URL_DOS_LANCAMENTOS}/41`);
    envios[0].flush({});
    await f.app.assentar();
    (await f.app.chamada(URL_DO_RESUMO)).flush({
      ...RESUMO,
      saldo: 1,
      ultimosLancamentos: [APLICACAO],
    });
    await f.app.assentar();

    expect(f.dialogo()).toBeNull();
    expect(f.textoDos('li[appLinhaDeLancamento]')).toHaveLength(1);
    expect(f.textoDos('app-valor-em-dinheiro')[0]).toBe('R$ 1 ,00');
    expect(document.activeElement).toBe(f.tela().querySelector('h1'));
  });

  for (const [status, corpo, mensagem] of [
    [409, { detail: 'O saldo investido ficaria negativo em 19/12/2026.' }, 'negativo em 19/12'],
    [500, null, 'Não houve confirmação ao excluir.'],
  ] as const) {
    it(`CA5/CA6: a exclusão com ${status} mostra o erro, nada muda e dá para repetir`, async () => {
      const f = await abrirComLancamentos({ ultimos: ULTIMOS });
      await f.editar(1);
      await f.acionar(f.botaoDe('Excluir lançamento'));
      await f.acionar(f.botaoDe('Excluir'));

      f.escritas()[0].flush(corpo, { status, statusText: 'Falha' });
      await f.app.assentar();

      expect(f.alerta()).toContain(mensagem);
      expect(f.app.http.match((p) => p.url === URL_DO_RESUMO)).toHaveLength(0);
      await f.acionar(f.botaoDe('Excluir'));
      expect(f.escritas()).toHaveLength(1);
    });
  }

  for (const acao of ['salvar', 'excluir'] as const) {
    it(`ao ${acao} um lançamento já excluído, avisa, só deixa fechar e atualiza`, async () => {
      const f = await abrirComLancamentos({ ultimos: ULTIMOS });
      await f.editar(0);
      if (acao === 'salvar') {
        await f.salvar();
      } else {
        await f.acionar(f.botaoDe('Excluir lançamento'));
        await f.acionar(f.botaoDe('Excluir'));
      }

      f.escritas()[0].flush(
        { detail: 'Lançamento não encontrado.' },
        { status: 404, statusText: 'Not Found' },
      );
      await f.app.assentar();

      expect(f.alerta()).toContain('Lançamento não encontrado.');
      expect(
        [...f.dialogo()!.querySelectorAll('button')].map((b) => b.textContent!.trim()),
      ).toEqual(['Fechar']);
      expect(f.app.http.match((p) => p.url === URL_DO_RESUMO)).toHaveLength(1);
    });
  }
});
