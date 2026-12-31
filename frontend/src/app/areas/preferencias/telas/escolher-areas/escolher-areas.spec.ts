import { Aplicacao, usuarioSem } from '@testes/montar';
import { textoDe } from '@testes/texto';

const ESCOLHA = '/api/conta/areas';
const TODAS = { financas: true, treino: true, tarefas: true, agenda: true };

async function abrir(url: string, escolhidas = false): Promise<Aplicacao> {
  const app = new Aplicacao();
  app.abrir(url);
  await app.comSessao(usuarioSem([], escolhidas));
  return app;
}

const caixas = (app: Aplicacao) => [
  ...app.tela.querySelectorAll<HTMLInputElement>('app-escolher-areas input[type=checkbox]'),
];
const continuar = (app: Aplicacao) =>
  app.elemento<HTMLButtonElement>('app-escolher-areas .acao button')!;

async function acionar(app: Aplicacao, elemento: HTMLElement): Promise<void> {
  elemento.click();
  await app.assentar();
}

describe('Escolher áreas', () => {
  afterEach(() => sessionStorage.clear());

  it('quem ainda não escolheu vê a tela com as quatro áreas marcadas e a nota sobre Hoje', async () => {
    const app = await abrir('/');

    expect(app.router.url).toBe('/escolher-areas');
    expect(app.elemento('app-menu-lateral')).toBeNull();
    expect(
      [...app.tela.querySelectorAll('app-cartao-de-area')].map((cartao) => textoDe(cartao)),
    ).toEqual([
      'Finanças Saldo, gastos, receitas e investimentos.',
      'Treino Fichas, treino do dia e carga.',
      'Tarefas Tarefas do dia, diárias e com prazo.',
      'Agenda Eventos do Google Agenda.',
    ]);
    expect(caixas(app).map((caixa) => caixa.checked)).toEqual([true, true, true, true]);
    expect(app.texto).toContain('Hoje fica sempre disponível');
    expect(document.title).toBe('Escolher áreas · Prumo');
  });

  it('Continuar sem mexer grava as quatro ligadas e leva a Hoje', async () => {
    const app = await abrir('/');

    await acionar(app, continuar(app));
    const pedido = await app.chamada(ESCOLHA);
    expect(pedido.request.method).toBe('PUT');
    expect(pedido.request.body).toEqual(TODAS);
    pedido.flush({ areas: TODAS, areasEscolhidas: true });
    await app.assentar();

    expect(app.router.url).toBe('/');
    expect(app.elemento('app-hoje')).not.toBeNull();
  });

  it('grava só o que ficou marcado e segue para a rota pedida', async () => {
    const app = await abrir('/tarefas');
    expect(app.router.url).toBe('/escolher-areas');

    await acionar(app, caixas(app)[3]);
    await acionar(app, continuar(app));
    const pedido = await app.chamada(ESCOLHA);
    expect(pedido.request.body).toEqual({ ...TODAS, agenda: false });
    pedido.flush({ areas: { ...TODAS, agenda: false }, areasEscolhidas: true });
    await app.assentar();

    expect(app.router.url).toBe('/tarefas');
    expect(app.texto).not.toContain('Agenda');
  });

  it('depois do login, a rota guardada antes dele sobrevive à tela de escolha', async () => {
    sessionStorage.setItem('prumo.rota-pedida', '/treino');
    const app = await abrir('/');
    expect(app.router.url).toBe('/escolher-areas');

    await acionar(app, continuar(app));
    (await app.chamada(ESCOLHA)).flush({ areas: TODAS, areasEscolhidas: true });
    await app.assentar();

    expect(app.router.url).toBe('/treino');
  });

  it('se a rota pedida é de uma área desligada, vai para Hoje', async () => {
    const app = await abrir('/financas');

    await acionar(app, caixas(app)[0]);
    await acionar(app, continuar(app));
    const pedido = await app.chamada(ESCOLHA);
    pedido.flush({ areas: { ...TODAS, financas: false }, areasEscolhidas: true });
    await app.assentar();

    expect(app.router.url).toBe('/');
  });

  it('aceita desmarcar todas as áreas', async () => {
    const app = await abrir('/');

    for (const caixa of caixas(app)) {
      await acionar(app, caixa);
    }
    await acionar(app, continuar(app));

    const pedido = await app.chamada(ESCOLHA);
    expect(pedido.request.body).toEqual({
      financas: false,
      treino: false,
      tarefas: false,
      agenda: false,
    });
  });

  it('enquanto salva, o botão fica desabilitado e diz "Salvando…"', async () => {
    const app = await abrir('/');

    await acionar(app, continuar(app));
    await app.chamada(ESCOLHA);

    expect(continuar(app).disabled).toBe(true);
    expect(textoDe(continuar(app))).toBe('Salvando…');
  });

  it('se não salvar, avisa, mantém a escolha e deixa tentar de novo', async () => {
    const app = await abrir('/');
    await acionar(app, caixas(app)[1]);

    await acionar(app, continuar(app));
    (await app.chamada(ESCOLHA)).flush(null, { status: 500, statusText: 'Erro' });
    await app.assentar();

    expect(app.router.url).toBe('/escolher-areas');
    expect(app.elemento('app-escolher-areas [role=alert]')?.textContent).toContain(
      'Não foi possível salvar',
    );
    expect(textoDe(continuar(app))).toBe('Tentar de novo');
    expect(caixas(app).map((caixa) => caixa.checked)).toEqual([true, false, true, true]);

    await acionar(app, continuar(app));
    const outro = await app.chamada(ESCOLHA);
    expect(outro.request.body).toEqual({ ...TODAS, treino: false });
    outro.flush({ areas: { ...TODAS, treino: false }, areasEscolhidas: true });
    await app.assentar();
    expect(app.router.url).toBe('/');
  });

  it('quem já escolheu não vê a tela: o endereço leva a Hoje', async () => {
    const app = await abrir('/escolher-areas', true);

    expect(app.router.url).toBe('/');
  });

  it('quem acabou de entrar e ainda não escolheu vai da tela Entrar para a escolha', async () => {
    const app = await abrir('/entrar');

    expect(app.router.url).toBe('/escolher-areas');
  });

  it('sem sessão, o endereço leva a Entrar', async () => {
    const app = new Aplicacao();
    app.abrir('/escolher-areas');
    await app.semSessao();

    expect(app.router.url).toBe('/entrar');
    expect(sessionStorage.getItem('prumo.rota-pedida')).toBeNull();
  });
});
