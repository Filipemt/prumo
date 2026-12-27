import { RESUMO, URL_DO_RESUMO } from '../../dados/testes/resumo';
import {
  HOJE,
  URL_DAS_CATEGORIAS,
  URL_DOS_LANCAMENTOS,
  abrirComLancamentos,
} from '../../testes/formulario';

describe('Finanças: lançar', () => {
  afterEach(() => sessionStorage.clear());

  for (const [gatilho, seletor] of [
    ['o "+" da barra', 'app-barra-inferior button'],
    ['"Lançar" do cabeçalho', '.lancar-no-cabecalho'],
    ['"Lançar" do painel do celular', '.lancar-no-painel'],
  ]) {
    it(`CA1: ${gatilho} abre o formulário em Gasto, com a data de São Paulo`, async () => {
      const f = await abrirComLancamentos({ telaLarga: seletor === '.lancar-no-cabecalho' });

      await f.acionar(f.app.elemento(seletor)!);
      await f.responderCategorias();

      expect(f.campo('tipo').value).toBe('GASTO');
      expect(f.campo('data').value).toBe(HOJE);
      expect(f.campo('valor').value).toBe('');
      expect(f.dialogo()!.querySelector('h2')!.textContent!.trim()).toBe('Novo lançamento');
    });
  }

  it('CA2: a categoria só aparece em Gasto, e as opções vêm da API', async () => {
    const f = await abrirComLancamentos();
    await f.lancar();

    expect(
      [...f.campo<HTMLSelectElement>('categoriaId').querySelectorAll('option')].map((opcao) =>
        opcao.textContent!.trim(),
      ),
    ).toEqual(['Escolha', 'Mercado', 'Transporte', 'Outros']);
    for (const tipo of ['RECEITA', 'INVESTIMENTO', 'RESGATE']) {
      await f.preencher({ tipo });
      expect(f.campo('categoriaId')).toBeNull();
    }
    await f.preencher({ tipo: 'GASTO' });
    expect(f.campo('categoriaId')).not.toBeNull();
  });

  it('CA3: salva, fecha e mostra os valores que a API devolve depois', async () => {
    const f = await abrirComLancamentos();
    await f.lancar();
    await f.preencher({ valor: '1.234,56', categoriaId: '2', descricao: ' Feira de exemplo ' });

    await f.salvar();
    const [envio] = f.escritas();
    expect(envio.request.method).toBe('POST');
    expect(envio.request.url).toBe(URL_DOS_LANCAMENTOS);
    expect(envio.request.body).toEqual({
      tipo: 'GASTO',
      valor: 1234.56,
      categoriaId: 2,
      descricao: 'Feira de exemplo',
      data: HOJE,
    });
    envio.flush({}, { status: 201, statusText: 'Created' });
    await f.app.assentar();

    expect(f.dialogo()).toBeNull();
    (await f.app.chamada(URL_DO_RESUMO)).flush({ ...RESUMO, saldo: 77.7 });
    await f.app.assentar();
    expect(f.textoDos('app-valor-em-dinheiro')[0]).toBe('R$ 77 ,70');
  });

  it('CA3: fora de Gasto, o pedido não leva categoria', async () => {
    const f = await abrirComLancamentos();
    await f.lancar();
    await f.preencher({ valor: '10', categoriaId: '1' });
    await f.preencher({ tipo: 'RECEITA', data: '2026-11-30' });

    await f.salvar();

    expect(f.escritas()[0].request.body).toEqual({
      tipo: 'RECEITA',
      valor: 10,
      descricao: '',
      data: '2026-11-30',
    });
  });

  it('CA3: num mês passado, recarrega o mês que estava aberto', async () => {
    const f = await abrirComLancamentos({ url: '/financas?mes=2026-11' });
    await f.lancar();
    await f.preencher({ valor: '10', categoriaId: '1' });

    await f.salvar();
    f.escritas()[0].flush({});
    await f.app.assentar();

    expect(f.app.http.match((p) => p.url === URL_DO_RESUMO)[0].request.urlWithParams).toBe(
      `${URL_DO_RESUMO}?mes=2026-11`,
    );
  });

  for (const [caso, valores, campo, mensagem] of [
    ['valor vazio', { categoriaId: '1' }, 'valor', 'Informe o valor.'],
    [
      'valor zero',
      { valor: '0,00', categoriaId: '1' },
      'valor',
      'O valor deve ser maior que zero.',
    ],
    ['gasto sem categoria', { valor: '10' }, 'categoriaId', 'Escolha a categoria do gasto.'],
    [
      'data futura',
      { valor: '10', categoriaId: '1', data: '2026-12-24' },
      'data',
      'A data não pode ser futura.',
    ],
    ['data vazia', { valor: '10', categoriaId: '1', data: '' }, 'data', 'Informe a data.'],
  ] as const) {
    it(`CA4: ${caso} mostra a mensagem no campo e nada é enviado`, async () => {
      const f = await abrirComLancamentos();
      await f.lancar();
      await f.preencher(valores);

      await f.salvar();

      expect(f.erroDe(campo)).toBe(mensagem);
      expect(f.campo(campo).getAttribute('aria-invalid')).toBe('true');
      expect(document.activeElement).toBe(f.campo(campo));
      expect(f.escritas()).toHaveLength(0);
    });
  }

  it('CA4: o erro de campo da API aparece no campo, e o formulário fica', async () => {
    const f = await abrirComLancamentos();
    await f.lancar();
    await f.preencher({ valor: '10', categoriaId: '1' });
    await f.salvar();

    f.escritas()[0].flush(
      { detail: 'Confira os campos.', erros: { categoriaId: 'Categoria não encontrada.' } },
      { status: 400, statusText: 'Bad Request' },
    );
    await f.app.assentar();

    expect(f.erroDe('categoriaId')).toBe('Categoria não encontrada.');
    expect(f.campo('valor').value).toBe('10');
  });

  it('CA5: o 409 mostra a mensagem da API, e a tela não é recarregada', async () => {
    const f = await abrirComLancamentos();
    await f.lancar();
    await f.preencher({ tipo: 'RESGATE', valor: '900' });
    await f.salvar();
    const detail = 'O saldo investido ficaria negativo em 23/12/2026.';

    f.escritas()[0].flush({ detail }, { status: 409, statusText: 'Conflict' });
    await f.app.assentar();

    expect(f.alerta()).toContain(detail);
    expect(f.campo('valor').value).toBe('900');
    expect(f.app.http.match((p) => p.url === URL_DO_RESUMO)).toHaveLength(0);
  });

  for (const status of [0, 500, 403]) {
    it(`CA6: com a falha ${status}, mostra o erro, mantém o digitado e deixa repetir`, async () => {
      const f = await abrirComLancamentos();
      await f.lancar();
      await f.preencher({ valor: '12,30', categoriaId: '1', descricao: 'Exemplo' });
      await f.salvar();

      const [envio] = f.escritas();
      if (status === 0) {
        envio.error(new ProgressEvent('error'));
      } else {
        envio.flush(null, { status, statusText: 'Falha' });
      }
      await f.app.assentar();

      // O 403 é recusa: o pedido não chegou a ser aceito.
      expect(f.alerta()).toContain(
        status === 403 ? 'Não foi possível salvar.' : 'Não houve confirmação ao salvar.',
      );
      expect(f.campo('valor').value).toBe('12,30');
      expect(f.campo('descricao').value).toBe('Exemplo');
      // Nada é reenviado sozinho.
      expect(f.escritas()).toHaveLength(0);

      await f.salvar();
      expect(f.escritas()).toHaveLength(1);
    });
  }

  it('CA6: sem as categorias, avisa e deixa carregar de novo sem perder o valor', async () => {
    const f = await abrirComLancamentos();
    await f.acionar(f.app.elemento('.lancar-no-cabecalho')!);
    await f.preencher({ valor: '5' });
    (await f.app.chamada(URL_DAS_CATEGORIAS)).flush(null, { status: 500, statusText: 'Falha' });
    await f.app.assentar();
    expect(f.alerta()).toContain('Não foi possível carregar as categorias.');

    await f.acionar(f.botaoDe('Tentar de novo'));
    await f.responderCategorias();

    expect(f.alerta()).toBe('');
    expect(f.campo('valor').value).toBe('5');
  });

  it('CA7: com o salvamento em curso, outros toques não enviam de novo', async () => {
    const f = await abrirComLancamentos();
    await f.lancar();
    await f.preencher({ valor: '10', categoriaId: '1' });

    await f.salvar();
    await f.salvar();
    f.dialogo()!.querySelector('form')!.dispatchEvent(new Event('submit'));
    await f.app.assentar();

    expect(f.botaoDe('Salvando…').getAttribute('aria-disabled')).toBe('true');
    expect(f.escritas()).toHaveLength(1);
  });

  it('o 401 ao salvar leva a Entrar e tira o formulário', async () => {
    const f = await abrirComLancamentos();
    await f.lancar();
    await f.preencher({ valor: '10', categoriaId: '1' });
    await f.salvar();

    f.escritas()[0].flush(null, { status: 401, statusText: 'Unauthorized' });
    await f.app.assentar();

    expect(f.app.router.url).toBe('/entrar');
    expect(f.app.tela.querySelector('dialog')).toBeNull();
  });

  it('resposta de sucesso depois de fechado atualiza a tela e não mexe no formulário novo', async () => {
    const f = await abrirComLancamentos();
    await f.lancar();
    await f.preencher({ valor: '10', categoriaId: '1' });
    await f.salvar();
    const [envio] = f.escritas();
    await f.acionar(f.botaoDe('Cancelar'));
    await f.lancar();
    await f.preencher({ valor: '99' });

    envio.flush({});
    await f.app.assentar();

    expect(f.campo('valor').value).toBe('99');
    expect(f.app.http.match((p) => p.url === URL_DO_RESUMO)).toHaveLength(1);
  });

  it('falha depois de fechado é avisada na tela, que busca os valores de novo', async () => {
    const f = await abrirComLancamentos();
    await f.lancar();
    await f.preencher({ valor: '10', categoriaId: '1' });
    await f.salvar();
    const [envio] = f.escritas();
    await f.acionar(f.botaoDe('Cancelar'));

    envio.error(new ProgressEvent('error'));
    await f.app.assentar();

    expect(f.alerta()).toContain('Confira a lista antes de lançar de novo.');
    expect(f.app.http.match((p) => p.url === URL_DO_RESUMO)).toHaveLength(1);
  });

  it('"Cancelar" fecha sem enviar e devolve o foco ao botão de origem', async () => {
    const f = await abrirComLancamentos();
    await f.lancar();

    await f.acionar(f.botaoDe('Cancelar'));

    expect(f.dialogo()).toBeNull();
    expect(document.activeElement).toBe(f.app.elemento('.lancar-no-cabecalho'));
    expect(f.escritas()).toHaveLength(0);
  });
});
