import { INDISPONIVEL, abrirFinancas } from '../../testes/financas';
import { MES_PASSADO, RESUMO, URL_DO_RESUMO } from '../../dados/testes/resumo';
import { textoDe } from '../../../../testes/texto';

/** Nada disto pode aparecer antes de uma resposta com sucesso, nem depois de uma falha. */
const VALOR_OU_VAZIO = /R\$|0,00|nenhum|nada (por aqui|aplicado)/i;
const USUARIO = { nome: 'x', email: 'x@example.com' };

describe('Finanças: carregando, falha e sessão', () => {
  afterEach(() => sessionStorage.clear());

  for (const larga of [true, false]) {
    const onde = larga ? 'computador' : 'celular';

    it(`CA7 (${onde}): carregando mostra o esqueleto, sem valor nem "nenhum"`, async () => {
      const { tela, texto, anuncio } = await abrirFinancas('/financas', larga);

      expect(tela().querySelectorAll('app-esqueleto').length).toBeGreaterThan(10);
      expect(texto()).not.toMatch(VALOR_OU_VAZIO);
      expect(anuncio()).toBe('Carregando Finanças');
      expect(tela().querySelector('[role=alert]')).toBeNull();
    });

    it(`CA7 (${onde}): a falha mostra "Tentar de novo", sem valor nem "nenhum"`, async () => {
      const { falhar, tela, texto } = await abrirFinancas('/financas', larga);

      await falhar();

      expect(textoDe(tela().querySelector('[role=alert]'))).toBe(
        'Não foi possível carregar suas finanças Verifique a conexão e tente de novo. Tentar de novo',
      );
      expect(texto()).not.toMatch(VALOR_OU_VAZIO);
      expect(tela().querySelector('app-esqueleto, section')).toBeNull();
    });
  }

  it('"Tentar de novo" faz uma consulta só, mesmo com dois cliques, e leva o foco ao título', async () => {
    const { app, falhar, tela, texto, titulo } = await abrirFinancas();
    await falhar();
    const repetir = tela().querySelector<HTMLButtonElement>('[role=alert] button')!;

    repetir.click();
    repetir.click();
    await app.assentar();

    const pedidos = app.http.match(() => true);
    expect(pedidos.map((p) => p.request.urlWithParams)).toEqual([URL_DO_RESUMO]);
    expect(document.activeElement).toBe(tela().querySelector('h1'));
    expect(texto()).not.toMatch(VALOR_OU_VAZIO);

    pedidos[0].flush(RESUMO);
    await app.assentar();

    expect(titulo()).toBe('Dezembro 2026');
  });

  it('se a troca de mês falha, não sobra valor do outro mês, e dá para voltar', async () => {
    const { responder, mudarDeMes, falhar, texto, titulo, indisponivel } = await abrirFinancas();
    await responder(RESUMO);

    await mudarDeMes('Mês anterior', '2026-11');
    expect(titulo()).toBe('Novembro 2026');
    expect(texto()).not.toMatch(VALOR_OU_VAZIO);

    await falhar();

    expect(titulo()).toBe('Novembro 2026');
    expect(texto()).not.toMatch(VALOR_OU_VAZIO);
    expect(texto()).not.toContain('Padaria');
    expect(indisponivel('Próximo mês')).toBe(false);
  });

  it('com 401 volto a Entrar, guardando o mês que eu via', async () => {
    const { app, falhar } = await abrirFinancas('/financas?mes=2026-11');

    await falhar({ status: 401, statusText: 'Unauthorized' });

    expect(app.router.url).toBe('/entrar');
    expect(sessionStorage.getItem('prumo.rota-pedida')).toBe('/financas?mes=2026-11');
  });

  it('ao sair da tela, a consulta em curso é cancelada', async () => {
    const { app, primeiro } = await abrirFinancas();

    app.abrir('/treino');
    (await app.chamada('/api/auth/me')).flush(USUARIO);
    await app.assentar();

    expect(primeiro.cancelled).toBe(true);
  });

  it('um 400 para o mês do endereço leva ao mês atual', async () => {
    const { app, falhar } = await abrirFinancas('/financas?mes=2999-01');

    await falhar({ status: 400, statusText: 'Bad Request' });
    (await app.chamada(URL_DO_RESUMO)).flush(RESUMO);
    await app.assentar();

    expect(app.router.url).toBe('/financas');
  });

  for (const mes of ['ontem', '2026-13']) {
    it(`o mês mal formado "${mes}" no endereço é ignorado`, async () => {
      const { primeiro } = await abrirFinancas(`/financas?mes=${mes}`);

      expect(primeiro.request.urlWithParams).toBe(URL_DO_RESUMO);
    });
  }

  it('outra falha com mês no endereço fica no mês, com "Tentar de novo"', async () => {
    const { app, falhar } = await abrirFinancas('/financas?mes=2026-11');

    await falhar(INDISPONIVEL);

    expect(app.router.url).toBe('/financas?mes=2026-11');
    app.http.verify();
  });

  it('recarregar num mês passado abre nele', async () => {
    const { primeiro, responder, titulo } = await abrirFinancas('/financas?mes=2026-11');
    expect(primeiro.request.urlWithParams).toBe(`${URL_DO_RESUMO}?mes=2026-11`);

    await responder(MES_PASSADO);

    expect(titulo()).toBe('Novembro 2026');
  });
});
