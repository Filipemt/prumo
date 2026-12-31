import { Aplicacao, usuarioSem } from '@testes/montar';
import { AreasLigadas } from '@nucleo/sessao/usuario';

async function entrarEm(url: string, desligadas: (keyof AreasLigadas)[]): Promise<Aplicacao> {
  const app = new Aplicacao();
  app.abrir(url);
  await app.comSessao(usuarioSem(desligadas));
  return app;
}

function destinos(app: Aplicacao, navegacao: string): string[] {
  return [...app.tela.querySelectorAll(`${navegacao} nav a`)].map(
    (link) => link.textContent?.trim() ?? '',
  );
}

describe('Navegação com áreas desligadas', () => {
  afterEach(() => sessionStorage.clear());

  it('o menu lateral perde as áreas desligadas e mantém Hoje', async () => {
    const app = await entrarEm('/', ['financas', 'agenda']);

    expect(destinos(app, 'app-menu-lateral')).toEqual(['Hoje', 'Treino', 'Tarefas']);
  });

  it('a barra inferior perde as áreas desligadas e mantém o botão Adicionar', async () => {
    const app = await entrarEm('/', ['financas', 'treino']);

    const itens = [...app.tela.querySelectorAll('app-barra-inferior nav > *')].map(
      (item) => item.textContent?.trim() || item.getAttribute('aria-label'),
    );
    expect(itens).toEqual(['Hoje', 'Adicionar', 'Agenda']);
  });

  it('sem nenhuma área, só Hoje aparece nas duas navegações', async () => {
    const app = await entrarEm('/', ['financas', 'treino', 'tarefas', 'agenda']);

    expect(destinos(app, 'app-menu-lateral')).toEqual(['Hoje']);
    expect(destinos(app, 'app-barra-inferior')).toEqual(['Hoje']);
  });

  for (const [url, area] of [
    ['/financas', 'financas'],
    ['/financas/lancamentos', 'financas'],
    ['/treino', 'treino'],
    ['/treino/fichas', 'treino'],
    ['/treino/fichas/nova', 'treino'],
    ['/treino/fichas/3', 'treino'],
    ['/treino/historico', 'treino'],
    ['/tarefas', 'tarefas'],
    ['/tarefas/historico', 'tarefas'],
    ['/agenda', 'agenda'],
  ] as const) {
    it(`abrir ${url} com ${area} desligada leva a Hoje`, async () => {
      const app = await entrarEm(url, [area]);

      expect(app.router.url).toBe('/');
      expect(app.elemento('app-hoje')).not.toBeNull();
    });
  }

  it('o endereço de uma área ligada abre normalmente', async () => {
    const app = await entrarEm('/tarefas/historico', ['financas', 'treino', 'agenda']);

    expect(app.router.url).toBe('/tarefas/historico');
  });

  it('as Preferências abrem mesmo sem nenhuma área ligada', async () => {
    const app = await entrarEm('/preferencias', ['financas', 'treino', 'tarefas', 'agenda']);

    expect(app.router.url).toBe('/preferencias');
  });
});
