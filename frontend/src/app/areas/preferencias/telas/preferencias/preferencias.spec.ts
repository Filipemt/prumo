import { Aplicacao, usuarioSem } from '@testes/montar';
import { textoDe } from '@testes/texto';
import { Usuario } from '@nucleo/sessao/usuario';

const ESCOLHA = '/api/conta/areas';
const TODAS = { financas: true, treino: true, tarefas: true, agenda: true };

async function abrir(usuario: Usuario = usuarioSem()): Promise<Aplicacao> {
  const app = new Aplicacao();
  app.abrir('/preferencias');
  await app.comSessao(usuario);
  return app;
}

const interruptores = (app: Aplicacao) => [
  ...app.tela.querySelectorAll<HTMLInputElement>('app-preferencias input[role=switch]'),
];
const menu = (app: Aplicacao) =>
  [...app.tela.querySelectorAll('app-menu-lateral nav a')].map((link) => textoDe(link));

async function ligar(app: Aplicacao, posicao: number): Promise<void> {
  interruptores(app)[posicao].click();
  await app.assentar();
}

describe('Preferências', () => {
  afterEach(() => sessionStorage.clear());

  it('mostra as quatro áreas com o estado salvo', async () => {
    const app = await abrir(usuarioSem(['treino', 'agenda']));

    expect(app.router.url).toBe('/preferencias');
    expect(document.title).toBe('Preferências · Prumo');
    expect(textoDe(app.elemento('h1'))).toBe('Preferências');
    expect(
      interruptores(app).map((campo) => [
        campo.ariaLabel ?? campo.getAttribute('aria-label'),
        campo.checked,
      ]),
    ).toEqual([
      ['Finanças', true],
      ['Treino', false],
      ['Tarefas', true],
      ['Agenda', false],
    ]);
    expect(app.texto).toContain('Hoje fica sempre disponível');
  });

  for (const [onde, seletor] of [
    ['desktop', 'app-menu-lateral app-menu-da-conta'],
    ['mobile', '.conta-no-topo'],
  ]) {
    it(`o menu da conta (${onde}) tem Preferências e ele abre a tela`, async () => {
      const app = new Aplicacao();
      app.abrir('/financas');
      await app.comSessao();
      app.elemento<HTMLButtonElement>(`${seletor} .gatilho`)!.click();
      await app.assentar();

      const link = app.elemento<HTMLAnchorElement>(`${seletor} .painel a`)!;
      expect(textoDe(link)).toBe('Preferências');
      link.click();
      (await app.chamada('/api/auth/me')).flush(usuarioSem());
      await app.assentar();

      expect(app.router.url).toBe('/preferencias');
      expect(app.elemento(`${seletor} .painel`)).toBeNull();
    });
  }

  it('desligar tem efeito imediato no menu e grava as quatro áreas', async () => {
    const app = await abrir();
    expect(menu(app)).toContain('Finanças');

    await ligar(app, 0);

    expect(menu(app)).not.toContain('Finanças');
    const pedido = await app.chamada(ESCOLHA);
    expect(pedido.request.method).toBe('PUT');
    expect(pedido.request.body).toEqual({ ...TODAS, financas: false });
    pedido.flush({ areas: { ...TODAS, financas: false }, areasEscolhidas: true });
    await app.assentar();
    expect(interruptores(app)[0].checked).toBe(false);
    expect(menu(app)).not.toContain('Finanças');
  });

  it('religar a área a traz de volta ao menu', async () => {
    const app = await abrir(usuarioSem(['agenda']));
    expect(menu(app)).not.toContain('Agenda');

    await ligar(app, 3);

    expect(menu(app)).toContain('Agenda');
    const pedido = await app.chamada(ESCOLHA);
    expect(pedido.request.body).toEqual(TODAS);
    pedido.flush({ areas: TODAS, areasEscolhidas: true });
  });

  it('se não salvar, o interruptor volta, o menu também, e avisa', async () => {
    const app = await abrir();

    await ligar(app, 2);
    (await app.chamada(ESCOLHA)).flush(null, { status: 500, statusText: 'Erro' });
    await app.assentar();

    expect(interruptores(app)[2].checked).toBe(true);
    expect(menu(app)).toContain('Tarefas');
    expect(app.elemento('app-preferencias [role=alert]')?.textContent).toContain(
      'Não foi possível salvar',
    );
  });

  it('o aviso some na próxima tentativa que dá certo', async () => {
    const app = await abrir();
    await ligar(app, 2);
    (await app.chamada(ESCOLHA)).flush(null, { status: 500, statusText: 'Erro' });
    await app.assentar();

    await ligar(app, 2);
    (await app.chamada(ESCOLHA)).flush({
      areas: { ...TODAS, tarefas: false },
      areasEscolhidas: true,
    });
    await app.assentar();

    expect(app.elemento('app-preferencias [role=alert]')).toBeNull();
    expect(interruptores(app)[2].checked).toBe(false);
  });

  it('enquanto uma gravação não termina, outro interruptor não muda', async () => {
    const app = await abrir();
    await ligar(app, 0);
    const pedido = await app.chamada(ESCOLHA);

    await ligar(app, 1);

    expect(interruptores(app)[1].checked).toBe(true);
    pedido.flush({ areas: { ...TODAS, financas: false }, areasEscolhidas: true });
    await app.assentar();
    expect(app.http.match(ESCOLHA)).toHaveLength(0);
  });

  it('desligar todas as áreas é aceito e Hoje continua no menu', async () => {
    const app = await abrir(usuarioSem(['financas', 'treino', 'tarefas']));

    await ligar(app, 3);

    expect(menu(app)).toEqual(['Hoje']);
    (await app.chamada(ESCOLHA)).flush({
      areas: { financas: false, treino: false, tarefas: false, agenda: false },
      areasEscolhidas: true,
    });
  });
});
