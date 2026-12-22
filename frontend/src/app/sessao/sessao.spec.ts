import { HttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { GuardsCheckEnd } from '@angular/router';
import { filter, take } from 'rxjs';
import { Aplicacao, USUARIO } from '../testes/montar';

const CHAVE = 'prumo.rota-pedida';

describe('Sessão e rotas', () => {
  afterEach(() => sessionStorage.clear());

  it('CA1: sem sessão, ao abrir uma rota interna vejo Entrar', async () => {
    const app = new Aplicacao();
    app.abrir('/financas');
    await app.semSessao();

    expect(app.router.url).toBe('/entrar');
    expect(app.texto).toContain('Continuar com Google');
    expect(app.elemento('app-menu-lateral')).toBeNull();
  });

  it('CA1: depois do login volto à rota pedida', async () => {
    const antes = new Aplicacao();
    antes.abrir('/treino');
    await antes.semSessao();

    // O Google devolve o navegador para "/", numa carga nova da aplicação.
    const depois = new Aplicacao();
    depois.abrir('/');
    await depois.comSessao();

    expect(depois.router.url).toBe('/treino');
    expect(depois.elemento('h1')?.textContent).toContain('Treino');
    expect(sessionStorage.getItem(CHAVE)).toBeNull();
  });

  it('CA2: sem outra rota pedida, depois do login vou para Hoje', async () => {
    const app = new Aplicacao();
    app.abrir('/');
    await app.comSessao();

    expect(app.router.url).toBe('/');
    expect(app.elemento('h1')?.textContent).toContain('Hoje');
  });

  it('CA2: pedir Hoje sem sessão descarta a rota pedida antes', async () => {
    sessionStorage.setItem(CHAVE, '/agenda');
    const app = new Aplicacao();
    app.abrir('/');
    await app.semSessao();

    expect(sessionStorage.getItem(CHAVE)).toBeNull();
  });

  it('CA3: já com sessão, ao abrir Entrar vou para Hoje', async () => {
    const app = new Aplicacao();
    app.abrir('/entrar');
    await app.comSessao();

    expect(app.router.url).toBe('/');
    expect(app.texto).not.toContain('Continuar com Google');
  });

  it('CA5: quando uma chamada recebe 401, volto para Entrar', async () => {
    const app = new Aplicacao();
    app.abrir('/financas');
    await app.comSessao();

    TestBed.inject(HttpClient)
      .get('/api/qualquer')
      .subscribe({ error: () => undefined });
    (await app.chamada('/api/qualquer')).flush(null, { status: 401, statusText: 'Unauthorized' });
    await app.assentar();

    expect(app.router.url).toBe('/entrar');
    expect(sessionStorage.getItem(CHAVE)).toBe('/financas');
  });

  it('CA5: trocar de área com a sessão expirada leva a Entrar e guarda a área', async () => {
    const app = new Aplicacao();
    app.abrir('/');
    await app.comSessao();

    app.abrir('/agenda');
    await app.semSessao();

    expect(app.router.url).toBe('/entrar');
    expect(sessionStorage.getItem(CHAVE)).toBe('/agenda');
  });

  it('CA5: outro erro numa chamada não encerra a sessão', async () => {
    const app = new Aplicacao();
    app.abrir('/financas');
    await app.comSessao();

    TestBed.inject(HttpClient)
      .get('/api/qualquer')
      .subscribe({ error: () => undefined });
    (await app.chamada('/api/qualquer')).flush(null, { status: 500, statusText: 'Erro' });
    await app.assentar();

    expect(app.router.url).toBe('/financas');
  });

  it('mostra "Carregando" enquanto consulta a sessão, sem área nem Entrar', async () => {
    const app = new Aplicacao();
    app.abrir('/financas');
    const pedido = await app.chamada('/api/auth/me');

    expect(app.elemento('[role=status]')?.textContent).toContain('Carregando');
    expect(app.elemento('h1')).toBeNull();
    expect(app.texto).not.toContain('Continuar com Google');

    pedido.flush(USUARIO);
    await app.assentar();
    expect(app.elemento('[role=status]')).toBeNull();
  });

  it('se a consulta da sessão falha, mostra o erro e deixa tentar de novo', async () => {
    const app = new Aplicacao();
    app.abrir('/financas');
    (await app.chamada('/api/auth/me')).flush(null, { status: 500, statusText: 'Erro' });
    await app.assentar();

    expect(app.elemento('[role=alert]')?.textContent).toContain('Não foi possível abrir o Prumo');
    expect(app.elemento('app-menu-lateral')).toBeNull();
    expect(app.texto).not.toContain('Continuar com Google');

    app.elemento<HTMLButtonElement>('[role=alert] button')?.click();
    await app.comSessao();

    expect(app.router.url).toBe('/financas');
    expect(app.elemento('h1')?.textContent).toContain('Finanças');
  });

  it('CA1: tentar de novo na volta do login vai à rota pedida e a consome', async () => {
    sessionStorage.setItem(CHAVE, '/treino');
    const app = new Aplicacao();
    app.abrir('/');
    (await app.chamada('/api/auth/me')).flush(null, { status: 503, statusText: 'Indisponível' });
    await app.assentar();

    app.elemento<HTMLButtonElement>('[role=alert] button')?.click();
    await app.comSessao();

    expect(app.router.url).toBe('/treino');
    expect(sessionStorage.getItem(CHAVE)).toBeNull();
  });

  it('CA1: tentar de novo sem sessão na raiz preserva a rota pedida', async () => {
    sessionStorage.setItem(CHAVE, '/treino');
    const app = new Aplicacao();
    app.abrir('/');
    (await app.chamada('/api/auth/me')).flush(null, { status: 503, statusText: 'Indisponível' });
    await app.assentar();

    app.elemento<HTMLButtonElement>('[role=alert] button')?.click();
    await app.semSessao();

    expect(app.router.url).toBe('/entrar');
    expect(sessionStorage.getItem(CHAVE)).toBe('/treino');
  });

  it('CA1: quem abre outra área direto fica nela, mesmo com rota guardada', async () => {
    sessionStorage.setItem(CHAVE, '/agenda');
    const app = new Aplicacao();
    app.abrir('/financas');
    await app.comSessao();

    expect(app.router.url).toBe('/financas');
    expect(sessionStorage.getItem(CHAVE)).toBeNull();
  });

  it('CA5: falha ao conferir a sessão na troca de área não derruba quem está dentro', async () => {
    const app = new Aplicacao();
    app.abrir('/');
    await app.comSessao();

    app.abrir('/agenda');
    (await app.chamada('/api/auth/me')).flush(null, { status: 500, statusText: 'Erro' });
    await app.assentar();

    expect(app.router.url).toBe('/agenda');
    expect(app.elemento('app-menu-lateral')).not.toBeNull();
  });

  it('CA5: 401 no meio de uma troca de área guarda a área de destino', async () => {
    const app = new Aplicacao();
    app.abrir('/');
    await app.comSessao();
    app.router.events
      .pipe(
        filter((evento) => evento instanceof GuardsCheckEnd),
        take(1),
      )
      .subscribe(() =>
        app.http.expectOne('/api/auth/me').flush(null, { status: 401, statusText: 'Unauthorized' }),
      );

    app.abrir('/agenda');
    await app.assentar();

    expect(app.router.url).toBe('/entrar');
    expect(sessionStorage.getItem(CHAVE)).toBe('/agenda');
  });

  it('se tentar de novo descobre que não há sessão, vai para Entrar', async () => {
    const app = new Aplicacao();
    app.abrir('/treino');
    (await app.chamada('/api/auth/me')).flush(null, { status: 500, statusText: 'Erro' });
    await app.assentar();

    app.elemento<HTMLButtonElement>('[role=alert] button')?.click();
    await app.semSessao();

    expect(app.router.url).toBe('/entrar');
    expect(sessionStorage.getItem(CHAVE)).toBe('/treino');
  });
});
