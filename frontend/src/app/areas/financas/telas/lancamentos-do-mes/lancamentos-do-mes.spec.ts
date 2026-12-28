import { URL_DOS_LANCAMENTOS } from '../../testes/formulario';
import { DOIS_DIAS, abrirLista } from '../../testes/lista';
import { gasto, lancamento } from '../../dados/testes/resumo';
import { textoDe } from '@testes/texto';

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

  it('o leitor de tela ouve o mês carregando e, depois, carregado', async () => {
    const f = await abrirLista();
    const anuncio = () => textoDe(f.tela().querySelector('[aria-live="polite"]'));

    expect(anuncio()).toBe('Carregando Dezembro 2026');
    await f.responder(DOIS_DIAS);

    expect(anuncio()).toBe('Dezembro 2026 carregado');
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

  it('o "+" da barra abre o formulário também nesta tela', async () => {
    const f = await abrirLista();
    await f.responder(DOIS_DIAS);

    await f.acionar(f.app.elemento('app-barra-inferior button')!);
    await f.responderCategorias();

    expect(textoDe(f.dialogo()!.querySelector('h2'))).toBe('Novo lançamento');
  });
});
