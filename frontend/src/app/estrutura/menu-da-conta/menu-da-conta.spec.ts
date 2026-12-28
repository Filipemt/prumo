import { HttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { Sessao } from '@nucleo/sessao/sessao';
import { Aplicacao, USUARIO } from '@testes/montar';

const RODAPE = 'app-menu-lateral app-menu-da-conta';

async function abrirMenu(onde = RODAPE): Promise<Aplicacao> {
  const app = new Aplicacao();
  app.abrir('/financas');
  await app.comSessao();
  app.elemento<HTMLButtonElement>(`${onde} .gatilho`)?.click();
  await app.assentar();
  return app;
}

function botaoSair(app: Aplicacao): HTMLButtonElement | null {
  return app.elemento<HTMLButtonElement>(`${RODAPE} .sair`);
}

describe('Menu da conta', () => {
  afterEach(() => {
    sessionStorage.clear();
    document.cookie = 'XSRF-TOKEN=; Max-Age=0; path=/';
  });

  for (const onde of [RODAPE, '.conta-no-topo']) {
    it(`CA6: o menu em "${onde}" mostra nome, e-mail e Sair`, async () => {
      const app = await abrirMenu(onde);

      const painel = app.elemento(`${onde} .painel`);
      expect(painel?.textContent).toContain(USUARIO.nome);
      expect(painel?.textContent).toContain(USUARIO.email);
      expect(painel?.querySelector('.sair')?.textContent?.trim()).toBe('Sair');
    });
  }

  it('o botão do menu lateral mostra o nome da conta', async () => {
    const app = await abrirMenu();

    expect(app.elemento(`${RODAPE} .gatilho`)?.textContent?.trim()).toBe(USUARIO.nome);
  });

  it('CA6: Sair encerra a sessão com CSRF e volta para Entrar', async () => {
    document.cookie = 'XSRF-TOKEN=token-de-teste; path=/';
    const app = await abrirMenu();

    botaoSair(app)?.click();
    const pedido = await app.chamada('/api/auth/logout');
    expect(pedido.request.method).toBe('POST');
    expect(pedido.request.headers.get('X-XSRF-TOKEN')).toBe('token-de-teste');
    pedido.flush(null, { status: 204, statusText: 'No Content' });
    await app.assentar();

    expect(app.router.url).toBe('/entrar');
    expect(app.texto).not.toContain(USUARIO.email);
    expect(TestBed.inject(Sessao).usuario()).toBeNull();
    expect(sessionStorage.getItem('prumo.rota-pedida')).toBeNull();
  });

  it('CA6: se a sessão expira enquanto saio, nenhuma rota fica guardada', async () => {
    const app = await abrirMenu();

    botaoSair(app)?.click();
    const saida = await app.chamada('/api/auth/logout');
    TestBed.inject(HttpClient)
      .get('/api/qualquer')
      .subscribe({ error: () => undefined });
    (await app.chamada('/api/qualquer')).flush(null, { status: 401, statusText: 'Unauthorized' });
    await app.assentar();
    saida.flush(null, { status: 204, statusText: 'No Content' });
    await app.assentar();

    expect(app.router.url).toBe('/entrar');
    expect(sessionStorage.getItem('prumo.rota-pedida')).toBeNull();
  });

  for (const [de, tecla] of [
    ['.sair', { key: 'Tab' }],
    ['.gatilho', { key: 'Tab', shiftKey: true }],
  ] as const) {
    it(`fecha quando o Tab sai do menu a partir de "${de}"`, async () => {
      const app = await abrirMenu();

      app
        .elemento(`${RODAPE} ${de}`)
        ?.dispatchEvent(new KeyboardEvent('keydown', { ...tecla, bubbles: true }));
      await app.assentar();

      expect(app.elemento(`${RODAPE} .painel`)).toBeNull();
    });
  }

  it('continua aberto quando o Tab anda dentro do menu', async () => {
    const app = await abrirMenu();

    for (const [de, shiftKey] of [
      ['.gatilho', false],
      ['.sair', true],
    ] as const) {
      app
        .elemento(`${RODAPE} ${de}`)
        ?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', shiftKey, bubbles: true }));
    }
    await app.assentar();

    expect(app.elemento(`${RODAPE} .painel`)).not.toBeNull();
  });

  it('enquanto sai, o botão fica desabilitado', async () => {
    const app = await abrirMenu();

    botaoSair(app)?.click();
    await app.chamada('/api/auth/logout');
    await new Promise((resolver) => setTimeout(resolver, 20));

    expect(botaoSair(app)?.disabled).toBe(true);
    expect(botaoSair(app)?.textContent).toContain('Saindo');
  });

  it('se Sair falha, avisa, mantém a sessão e deixa tentar de novo', async () => {
    const app = await abrirMenu();

    botaoSair(app)?.click();
    (await app.chamada('/api/auth/logout')).flush(null, { status: 500, statusText: 'Erro' });
    await app.assentar();

    expect(app.router.url).toBe('/financas');
    expect(app.elemento(`${RODAPE} [role=alert]`)?.textContent).toContain('Não foi possível sair');
    expect(botaoSair(app)?.disabled).toBe(false);
  });

  it('fecha com Esc e com um clique fora', async () => {
    const app = await abrirMenu();

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await app.assentar();
    expect(app.elemento(`${RODAPE} .painel`)).toBeNull();

    app.elemento<HTMLButtonElement>(`${RODAPE} .gatilho`)?.click();
    await app.assentar();
    app.elemento('h1')?.click();
    await app.assentar();
    expect(app.elemento(`${RODAPE} .painel`)).toBeNull();
  });
});
