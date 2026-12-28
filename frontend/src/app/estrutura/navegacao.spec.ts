import { Aplicacao, USUARIO } from '@testes/montar';

async function entrarEm(url: string): Promise<Aplicacao> {
  const app = new Aplicacao();
  app.abrir(url);
  await app.comSessao();
  return app;
}

function destinos(app: Aplicacao, navegacao: string): string[] {
  return [...app.tela.querySelectorAll(`${navegacao} nav a`)].map(
    (link) => `${link.textContent?.trim()} ${link.getAttribute('href')}`,
  );
}

describe('Navegação', () => {
  afterEach(() => sessionStorage.clear());

  it('CA8: o menu lateral tem as cinco áreas', async () => {
    const app = await entrarEm('/');

    expect(destinos(app, 'app-menu-lateral')).toEqual([
      'Hoje /',
      'Finanças /financas',
      'Treino /treino',
      'Tarefas /tarefas',
      'Agenda /agenda',
    ]);
  });

  it('CA8: a barra inferior não tem Tarefas e tem o botão Adicionar no meio', async () => {
    const app = await entrarEm('/');

    const itens = [...app.tela.querySelectorAll('app-barra-inferior nav > *')].map(
      (item) => item.textContent?.trim() || item.getAttribute('aria-label'),
    );
    expect(itens).toEqual(['Hoje', 'Finanças', 'Adicionar', 'Treino', 'Agenda']);
  });

  // Em `/` ele abre o Adicionar de Hoje, coberto em `adicionar-de-hoje.spec.ts`.
  for (const url of ['/treino', '/tarefas', '/agenda']) {
    it(`em ${url}, o "+" da barra continua sem ação`, async () => {
      const app = await entrarEm(url);
      const botao = app.elemento('app-barra-inferior button')!;

      botao.click();
      await app.assentar();

      expect(botao.getAttribute('aria-disabled')).toBe('true');
      expect(app.tela.querySelector('dialog')).toBeNull();
    });
  }

  it('o "+" ganha ação em Finanças e a perde ao sair dela', async () => {
    const app = await entrarEm('/financas');
    const botao = app.elemento('app-barra-inferior button')!;
    expect(botao.hasAttribute('aria-disabled')).toBe(false);

    app.abrir('/treino');
    (await app.chamada('/api/auth/me')).flush(USUARIO);
    await app.assentar();

    expect(botao.getAttribute('aria-disabled')).toBe('true');
  });

  for (const [url, titulo, cabecalho = titulo] of [
    ['/', 'Hoje'],
    ['/financas', 'Finanças'],
    // O título da tela do treino é o do design; a área continua "Treino".
    ['/treino', 'Treino', 'Treino do dia'],
    ['/tarefas', 'Tarefas'],
    ['/agenda', 'Agenda'],
  ]) {
    const tela = url === '/' ? 'a tela Hoje' : 'o título da área';
    it(`CA8: em ${url} mostra ${tela} e marca a área atual`, async () => {
      const app = await entrarEm(url);

      if (url === '/') {
        expect(app.elemento('app-hoje')).not.toBeNull();
      } else {
        expect(app.elemento('h1')?.textContent?.trim()).toBe(cabecalho);
      }
      const atual = app.elemento('app-menu-lateral a[aria-current=page]');
      expect(atual?.textContent?.trim()).toBe(titulo);
    });

    it(`CA8: em ${url} só a área atual fica destacada nas duas navegações`, async () => {
      const app = await entrarEm(url);

      const destacadas = (navegacao: string) =>
        [...app.tela.querySelectorAll(`${navegacao} nav a.ativo`)].map((link) =>
          link.textContent?.trim(),
        );
      expect(destacadas('app-menu-lateral')).toEqual([titulo]);
      expect(destacadas('app-barra-inferior')).toEqual(titulo === 'Tarefas' ? [] : [titulo]);
    });
  }

  it('o título do documento diz a área, e Entrar volta a ser só "Prumo"', async () => {
    const app = await entrarEm('/financas');
    expect(document.title).toBe('Finanças · Prumo');

    app.abrir('/');
    (await app.chamada('/api/auth/me')).flush(USUARIO);
    await app.assentar();
    expect(document.title).toBe('Hoje · Prumo');

    app.abrir('/agenda');
    (await app.chamada('/api/auth/me')).flush(null, { status: 401, statusText: 'Unauthorized' });
    await app.assentar();
    expect(document.title).toBe('Prumo');
  });

  it('rota desconhecida leva a Hoje', async () => {
    const app = await entrarEm('/nao-existe');

    expect(app.router.url).toBe('/');
  });
});
