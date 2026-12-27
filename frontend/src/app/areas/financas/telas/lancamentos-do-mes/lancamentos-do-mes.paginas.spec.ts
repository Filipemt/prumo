import { URL_DOS_LANCAMENTOS } from '../../testes/formulario';
import { abrirLista, muitos, paginaDe } from '../../testes/lista';
import { gasto, lancamento } from '../../dados/testes/resumo';
import { textoDe } from '../../../../testes/texto';

describe('Finanças: a lista do mês, página por página', () => {
  afterEach(() => sessionStorage.clear());

  it('CA3: "Carregar mais" relê desde o começo e chega a todos, sem repetir nem faltar', async () => {
    const todos = muitos(235);
    // As duas primeiras páginas dividem um dia: é o caso que precisa virar um grupo só.
    expect(todos[99].data).toBe(todos[100].data);
    const f = await abrirLista();
    await f.responder(todos);
    expect(f.linhas()).toHaveLength(100);

    await f.acionar(f.botao('Carregar mais')!);
    expect(await f.responder(todos)).toEqual([
      'mes=2026-12&pagina=0&tamanho=100',
      'mes=2026-12&pagina=1&tamanho=100',
    ]);
    await f.acionar(f.botao('Carregar mais')!);
    await f.responder(todos);

    expect(f.textos('.descricao')).toEqual(todos.map((item) => item.descricao));
    expect(f.botao('Carregar mais')).toBeUndefined();
    // Um dia dividido entre duas páginas é um grupo só.
    const dias = f.textos('h2');
    expect(new Set(dias).size).toBe(dias.length);
    expect(dias).toHaveLength(23);
    // O botão sumiu: o foco vai à primeira linha que chegou.
    expect(document.activeElement).toBe(f.linhas()[200].querySelector('button'));
  });

  for (const [caso, mudar] of [
    [
      'criado',
      (todos) => [{ ...gasto(999, 5, 'Novo de outra aba'), data: '2026-12-23' }, ...todos],
    ],
    ['excluído', (todos) => todos.filter((_, n) => n !== 3)],
    ['movido para o fim', (todos) => [...todos.slice(1), { ...todos[0], data: '2026-12-01' }]],
  ] as [string, (todos: ReturnType<typeof muitos>) => ReturnType<typeof muitos>][]) {
    it(`CA3: com um lançamento ${caso} entre uma página e outra, a lista fica igual à da API`, async () => {
      const todos = muitos(150);
      const f = await abrirLista();
      await f.responder(todos);
      const depois = mudar(todos);

      await f.acionar(f.botao('Carregar mais')!);
      await f.responder(depois);

      expect(f.textos('.descricao')).toEqual(depois.map((item) => item.descricao));
    });
  }

  it('CA3: páginas que não fecham entre si são lidas de novo, sem mostrar repetido', async () => {
    const todos = muitos(150);
    const f = await abrirLista();
    await f.responder(todos);
    await f.acionar(f.botao('Carregar mais')!);
    const [zero, um] = await f.pedidos();
    // Entre as duas respostas entrou um lançamento: a primeira da segunda página repete.
    zero.flush(paginaDe(todos, 0, 100));
    const depois = [{ ...gasto(999, 5, 'Novo'), data: '2026-12-23' }, ...todos];
    um.flush(paginaDe(depois, 1, 100));
    await f.app.assentar();

    expect(f.linhas()).toHaveLength(100);
    await f.responder(depois);

    expect(f.textos('.descricao')).toEqual(depois.map((item) => item.descricao));
  });

  it('CA3: um lançamento movido entre as duas respostas não aparece repetido', async () => {
    const todos = muitos(150);
    const f = await abrirLista();
    await f.responder(todos);
    await f.acionar(f.botao('Carregar mais')!);
    const [zero, um] = await f.pedidos();
    // O último passou para o topo: o total é o mesmo, e o centésimo vem também na segunda página.
    const depois = [{ ...todos[149], data: '2026-12-23' }, ...todos.slice(0, 149)];
    zero.flush(paginaDe(todos, 0, 100));
    um.flush(paginaDe(depois, 1, 100));
    await f.app.assentar();

    expect(f.linhas()).toHaveLength(100);
    await f.responder(depois);

    expect(f.textos('.descricao')).toEqual(depois.map((item) => item.descricao));
  });

  for (const [caso, ajustes, total, esperado] of [
    ['3 ajustes na primeira página', [1, 2, 3], 150, 'Compra 101'],
    ['15 ajustes e 110 lançamentos', Array.from({ length: 15 }, (_, n) => n), 110, 'Compra 101'],
    ['um ajuste no começo da segunda', [100], 150, 'Ajuste de saldo'],
    ['só ajustes depois da primeira', [100, 101], 102, 'Ajuste de saldo'],
  ] as const) {
    it(`com ${caso}, o foco vai à primeira linha nova que se pode tocar`, async () => {
      const todos = muitos(total).map((item, n) =>
        (ajustes as readonly number[]).includes(n)
          ? { ...lancamento(item.id, 'AJUSTE_SALDO', -1, -1), data: item.data }
          : item,
      );
      const f = await abrirLista();
      await f.responder(todos);

      await f.acionar(f.botao('Carregar mais')!);
      await f.responder(todos);

      expect(textoDe(document.activeElement!.querySelector('.descricao'))).toBe(esperado);
    });
  }

  it('CA3: uma exclusão entre as respostas não deixa lançamento de fora', async () => {
    // Com 250, a segunda página vem cheia e sem repetido: só o total denuncia.
    const todos = muitos(250);
    const f = await abrirLista();
    await f.responder(todos);
    await f.acionar(f.botao('Carregar mais')!);
    const [zero, um] = await f.pedidos();
    const depois = todos.filter((_, n) => n !== 3);
    zero.flush(paginaDe(todos, 0, 100));
    um.flush(paginaDe(depois, 1, 100));
    await f.app.assentar();

    expect(f.linhas()).toHaveLength(100);
    await f.responder(depois);

    expect(f.textos('.descricao')).toEqual(depois.slice(0, 200).map((item) => item.descricao));
  });

  it('CA3: página com menos itens do que o total promete é lida de novo', async () => {
    const todos = muitos(150);
    const f = await abrirLista();
    await f.responder(todos);
    await f.acionar(f.botao('Carregar mais')!);
    const [zero, um] = await f.pedidos();
    zero.flush(paginaDe(todos, 0, 100));
    // A contagem e os itens saem de consultas separadas na API.
    const pagina = paginaDe(todos, 1, 100);
    um.flush({ ...pagina, itens: pagina.itens.slice(1) });
    await f.app.assentar();

    expect(f.linhas()).toHaveLength(100);
    await f.responder(todos);

    expect(f.linhas()).toHaveLength(150);
  });

  it('outro mês começa de novo pela primeira página', async () => {
    const todos = muitos(150);
    const f = await abrirLista();
    await f.responder(todos);
    await f.acionar(f.botao('Carregar mais')!);
    await f.responder(todos);

    f.app.abrir('/financas/lancamentos?mes=2026-11');
    await f.app.assentar();

    expect((await f.pedidos()).map((p) => p.request.params.get('pagina'))).toEqual(['0']);
  });

  it('falha ao carregar mais mantém o que está na tela e deixa tentar de novo', async () => {
    const todos = muitos(150);
    const f = await abrirLista();
    await f.responder(todos);

    await f.acionar(f.botao('Carregar mais')!);
    await f.falhar();

    expect(f.linhas()).toHaveLength(100);
    expect(textoDe(f.tela().querySelector('app-alerta'))).toContain(
      'Não foi possível carregar mais lançamentos.',
    );
    expect(f.tela().querySelector('app-estado-de-erro')).toBeNull();

    await f.acionar(f.botao('Tentar de novo')!);
    expect(f.botao('Carregando…')!.getAttribute('aria-disabled')).toBe('true');
    await f.responder(todos);

    expect(f.linhas()).toHaveLength(150);
    expect(f.tela().querySelector('app-alerta')).toBeNull();
  });

  it('com "Carregar mais" em curso, outro toque não pede de novo', async () => {
    const f = await abrirLista();
    await f.responder(muitos(150));

    await f.acionar(f.botao('Carregar mais')!);
    await f.acionar(f.botao('Carregando…')!);

    expect(await f.pedidos()).toHaveLength(2);
    expect(f.app.http.match((p) => p.url === URL_DOS_LANCAMENTOS)).toHaveLength(0);
  });
});
