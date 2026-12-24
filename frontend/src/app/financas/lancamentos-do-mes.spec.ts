import { URL_DOS_LANCAMENTOS } from '../testes/formulario';
import { abrirLista, muitos, paginaDe } from '../testes/lista';
import { gasto, lancamento } from '../testes/resumo';
import { textoDe } from '../testes/texto';

const DOIS_DIAS = [
  { ...gasto(5, 20, 'Corrida de exemplo', 'Transporte'), data: '2026-12-20' },
  { ...gasto(4, 18.9, 'Padaria'), data: '2026-12-20' },
  lancamento(3, 'INVESTIMENTO', 500, -500, 'Aplicação de exemplo', '2026-12-05'),
];

describe('Finanças: todos os lançamentos do mês', () => {
  afterEach(() => sessionStorage.clear());

  it('CA2: agrupa por dia, do mais recente para o mais antigo, na ordem da API', async () => {
    const f = await abrirLista();

    const [consulta] = await f.responder(DOIS_DIAS);

    expect(consulta).toBe('mes=2026-12&pagina=0&tamanho=100');
    expect(f.titulo()).toBe('Dezembro 2026');
    expect(f.textos('h2')).toEqual(['20 de dezembro', '05 de dezembro']);
    expect(f.textos('li[appLinhaDeLancamento]')).toEqual([
      'Corrida de exemplo Transporte − 20,00',
      'Padaria Mercado − 18,90',
      'Aplicação de exemplo Investimento − 500,00',
    ]);
    // Nenhum total nem soma, e nada de busca ou filtro.
    expect(f.texto()).not.toContain('R$');
    expect(f.tela().querySelector('input, select')).toBeNull();
  });

  it('sem descrição, a linha mostra a categoria ou o tipo, sem data nem linha vazia', async () => {
    const f = await abrirLista();

    await f.responder([gasto(2, 9, '', 'Restaurante'), lancamento(1, 'RESGATE', 9, 9)]);

    expect(f.textos('li[appLinhaDeLancamento]')).toEqual([
      'Restaurante − 9,00',
      'Resgate Resgate + 9,00',
    ]);
    // O gasto sem descrição tem a categoria no título: não sobra uma segunda linha.
    expect(f.linhas()[0].querySelector('.detalhes')).toBeNull();
  });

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

  it('CA6: carregando não mostra vazio; erro tem "Tentar de novo"; vazio só com sucesso', async () => {
    const f = await abrirLista();
    expect(f.tela().querySelector('app-carregando-lancamentos')).not.toBeNull();
    expect(f.texto()).not.toContain('Nenhum');

    await f.falhar();
    expect(textoDe(f.tela().querySelector('app-estado-de-erro h2'))).toBe(
      'Não foi possível carregar os lançamentos',
    );
    expect(f.texto()).not.toContain('Nenhum');

    await f.acionar(f.botao('Tentar de novo')!);
    expect(f.tela().querySelector('app-carregando-lancamentos')).not.toBeNull();
    await f.responder([]);

    expect(textoDe(f.tela().querySelector('app-estado-vazio h2'))).toBe(
      'Nenhum lançamento em dezembro',
    );
    expect(f.botao('Carregar mais')).toBeUndefined();
  });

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

  it('o 401 leva a Entrar', async () => {
    const f = await abrirLista();

    await f.falhar(401);

    expect(f.app.router.url).toBe('/entrar');
  });

  it('o menu e o nome continuam em Finanças', async () => {
    const f = await abrirLista();
    await f.responder(DOIS_DIAS);

    const atuais = [...f.app.tela.querySelectorAll('[aria-current="page"]')].map(textoDe);
    expect(atuais).toEqual(['Finanças', 'Finanças']);
    expect(document.title).toBe('Finanças · Prumo');
  });

  it('CA4: tocar na linha edita, e a lista é lida de novo depois de salvar', async () => {
    const f = await abrirLista();
    await f.responder(DOIS_DIAS);
    await f.acionar(f.linhas()[1].querySelector('button')!);
    await f.responderCategorias();

    await f.acionar(f.dialogo()!.querySelector<HTMLElement>('button[type="submit"]')!);
    f.app.http.expectOne(`${URL_DOS_LANCAMENTOS}/4`).flush({});
    await f.app.assentar();
    // Os valores antigos ficam até os novos chegarem.
    expect(f.linhas()).toHaveLength(3);
    await f.responder([DOIS_DIAS[0], { ...DOIS_DIAS[1], descricao: 'Feira' }, DOIS_DIAS[2]]);

    expect(f.textos('.descricao')[1]).toBe('Feira');
    expect(document.activeElement).toBe(f.linhas()[1].querySelector('button'));
  });

  for (const [caso, restam, esperado] of [
    ['o último de um dia', DOIS_DIAS.slice(0, 2), 1],
    ['um do meio', [DOIS_DIAS[0], DOIS_DIAS[2]], 1],
  ] as const) {
    it(`CA4: excluir ${caso} leva o foco à linha que ficou no lugar`, async () => {
      const f = await abrirLista();
      await f.responder(DOIS_DIAS);
      const indice = DOIS_DIAS.findIndex((item) => !restam.includes(item));
      await f.acionar(f.linhas()[indice].querySelector('button')!);
      await f.responderCategorias();
      await f.acionar(f.botao('Excluir lançamento')!);
      await f.acionar(f.botao('Excluir')!);
      f.app.http.expectOne(`${URL_DOS_LANCAMENTOS}/${DOIS_DIAS[indice].id}`).flush({});
      await f.app.assentar();

      await f.responder([...restam]);

      expect(document.activeElement).toBe(f.linhas()[esperado].querySelector('button'));
      expect(f.textos('h2')).toHaveLength(restam.at(-1)!.data === '2026-12-05' ? 2 : 1);
    });
  }

  it('CA4: excluir o último do mês mostra o vazio, com o foco no título', async () => {
    const f = await abrirLista();
    await f.responder([DOIS_DIAS[0]]);
    await f.acionar(f.linhas()[0].querySelector('button')!);
    await f.responderCategorias();
    await f.acionar(f.botao('Excluir lançamento')!);
    await f.acionar(f.botao('Excluir')!);
    f.app.http.expectOne(`${URL_DOS_LANCAMENTOS}/5`).flush({});
    await f.app.assentar();

    await f.responder([]);

    expect(f.tela().querySelector('app-estado-vazio')).not.toBeNull();
    expect(document.activeElement).toBe(f.tela().querySelector('h1'));
  });

  it('CA4: a falha na releitura depois de gravar não deixa a lista velha na tela', async () => {
    const f = await abrirLista();
    await f.responder(DOIS_DIAS);
    await f.acionar(f.linhas()[0].querySelector('button')!);
    await f.responderCategorias();
    await f.acionar(f.dialogo()!.querySelector<HTMLElement>('button[type="submit"]')!);
    f.app.http.expectOne(`${URL_DOS_LANCAMENTOS}/5`).flush({});
    await f.app.assentar();

    await f.falhar();

    expect(f.linhas()).toHaveLength(0);
    expect(f.tela().querySelector('app-estado-de-erro')).not.toBeNull();
  });

  it('a linha de ajuste não abre nada', async () => {
    const f = await abrirLista();

    await f.responder([lancamento(1, 'AJUSTE_SALDO', -12, -12), gasto(2, 5, 'Café')]);

    expect(f.linhas()[0].querySelector('button')).toBeNull();
    expect(f.linhas()[1].querySelector('button')).not.toBeNull();
  });

  it('o "+" da barra abre o formulário também nesta tela', async () => {
    const f = await abrirLista();
    await f.responder(DOIS_DIAS);

    await f.acionar(f.app.elemento('app-barra-inferior button')!);
    await f.responderCategorias();

    expect(textoDe(f.dialogo()!.querySelector('h2'))).toBe('Novo lançamento');
  });
});
