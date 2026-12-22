import { Aplicacao } from '../testes/montar';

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

  for (const [url, titulo] of [
    ['/', 'Hoje'],
    ['/financas', 'Finanças'],
    ['/treino', 'Treino'],
    ['/tarefas', 'Tarefas'],
    ['/agenda', 'Agenda'],
  ]) {
    it(`CA8: em ${url} mostra a página provisória e marca a área atual`, async () => {
      const app = await entrarEm(url);

      expect(app.elemento('h1')?.textContent?.trim()).toBe(titulo);
      const atual = app.elemento('app-menu-lateral a[aria-current=page]');
      expect(atual?.textContent?.trim()).toBe(titulo);
    });
  }

  it('rota desconhecida leva a Hoje', async () => {
    const app = await entrarEm('/nao-existe');

    expect(app.router.url).toBe('/');
  });
});
