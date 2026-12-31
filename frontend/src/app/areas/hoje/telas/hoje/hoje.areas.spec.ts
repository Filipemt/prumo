import { Aplicacao, usuarioSem } from '@testes/montar';
import { textoDe } from '@testes/texto';
import { AreasLigadas } from '@nucleo/sessao/usuario';

async function abrirHoje(desligadas: (keyof AreasLigadas)[]) {
  const app = new Aplicacao();
  app.abrir('/');
  await app.comSessao(usuarioSem(desligadas));
  await app.assentar();
  const chamadas = app.http.match(() => true).map((pedido) => pedido.request.url);
  return { app, chamadas };
}

const titulos = (app: Aplicacao) =>
  [...app.tela.querySelectorAll('[appPainel].da-tela h2')].map((titulo) => textoDe(titulo));

const aPartir = (chamadas: string[], prefixo: string) =>
  chamadas.filter((url) => url.startsWith(prefixo));

describe('Hoje com áreas desligadas', () => {
  afterEach(() => sessionStorage.clear());

  it('sem Finanças: sem painel Dinheiro e sem consultar o resumo', async () => {
    const { app, chamadas } = await abrirHoje(['financas']);

    expect(titulos(app)).toEqual(['Agenda', 'Tarefas', 'Treino de hoje']);
    expect(aPartir(chamadas, '/api/financas')).toEqual([]);
    expect(aPartir(chamadas, '/api/tarefas')).not.toEqual([]);
  });

  it('sem Treino: sem painel Treino e sem consultar o treino', async () => {
    const { app, chamadas } = await abrirHoje(['treino']);

    expect(titulos(app)).toEqual(['Agenda', 'Tarefas', 'Dinheiro']);
    expect(aPartir(chamadas, '/api/treino')).toEqual([]);
  });

  it('sem Tarefas: sem painel, sem "Feito hoje" e sem consultar as tarefas', async () => {
    const { app, chamadas } = await abrirHoje(['tarefas']);

    expect(titulos(app)).toEqual(['Agenda', 'Treino de hoje', 'Dinheiro']);
    expect(aPartir(chamadas, '/api/tarefas')).toEqual([]);
    expect(app.elemento('app-barra-de-progresso')).toBeNull();
    expect(app.elemento('app-hoje app-esqueleto.progresso')).toBeNull();
  });

  it('sem Agenda: sem painel e sem consultar a agenda nem a conexão com o Google', async () => {
    const { app, chamadas } = await abrirHoje(['agenda']);

    expect(titulos(app)).toEqual(['Tarefas', 'Treino de hoje', 'Dinheiro']);
    expect(aPartir(chamadas, '/api/agenda')).toEqual([]);
    expect(aPartir(chamadas, '/api/conta/agenda')).toEqual([]);
  });

  it('com várias áreas desligadas, o painel que sobra marca a grade como parcial', async () => {
    const { app } = await abrirHoje(['financas', 'agenda']);

    expect(titulos(app)).toEqual(['Tarefas', 'Treino de hoje']);
    expect(app.elemento('.paineis')?.classList.contains('parcial')).toBe(true);
  });

  it('com todas ligadas a grade do design não muda', async () => {
    const { app } = await abrirHoje([]);

    expect(titulos(app)).toHaveLength(4);
    expect(app.elemento('.paineis')?.classList.contains('parcial')).toBe(false);
  });

  it('sem nenhuma área: aviso com link para Preferências, sem painéis, sem Adicionar e sem consultas', async () => {
    const { app, chamadas } = await abrirHoje(['financas', 'treino', 'tarefas', 'agenda']);

    expect(titulos(app)).toEqual([]);
    expect(app.texto).toContain('Nenhuma área ligada');
    const link = app.elemento<HTMLAnchorElement>('app-estado-vazio a');
    expect(link?.getAttribute('href')).toBe('/preferencias');
    expect(app.elemento('app-cabecalho-de-tela button')).toBeNull();
    expect(chamadas).toEqual([]);
    expect(app.elemento('app-hoje')).not.toBeNull();
  });

  it('o link do aviso abre as Preferências', async () => {
    const { app } = await abrirHoje(['financas', 'treino', 'tarefas', 'agenda']);

    app.elemento<HTMLAnchorElement>('app-estado-vazio a')!.click();
    (await app.chamada('/api/auth/me')).flush(
      usuarioSem(['financas', 'treino', 'tarefas', 'agenda']),
    );
    await app.assentar();

    expect(app.router.url).toBe('/preferencias');
  });

  it('só com Treino ligado não há o que adicionar: o botão some e o "+" fica sem ação', async () => {
    const { app } = await abrirHoje(['financas', 'tarefas', 'agenda']);

    expect(app.elemento('app-cabecalho-de-tela button')).toBeNull();
    expect(app.elemento('app-barra-inferior button')?.getAttribute('aria-disabled')).toBe('true');
  });
});

describe('Hoje: atalhos de adicionar com áreas desligadas', () => {
  afterEach(() => sessionStorage.clear());

  async function opcoes(desligadas: (keyof AreasLigadas)[]): Promise<string[]> {
    const { app } = await abrirHoje(desligadas);
    app.elemento<HTMLButtonElement>('app-cabecalho-de-tela button')!.click();
    await app.assentar();
    return [...app.tela.querySelectorAll('dialog app-opcao-de-adicionar button')].map((botao) =>
      textoDe(botao.querySelector('.titulo')),
    );
  }

  it('sem Finanças, o atalho Gasto some', async () => {
    expect(await opcoes(['financas'])).toEqual(['Tarefa']);
  });

  it('sem Tarefas, o atalho Tarefa some', async () => {
    expect(await opcoes(['tarefas'])).toEqual(['Gasto']);
  });

  it('com Finanças e Tarefas ligadas, os dois atalhos aparecem', async () => {
    expect(await opcoes(['treino', 'agenda'])).toEqual(['Gasto', 'Tarefa']);
  });

  it('desligar Treino não muda os atalhos: treino não tem atalho', async () => {
    expect(await opcoes(['treino'])).toEqual(['Gasto', 'Tarefa']);
  });
});
