import { FUSO } from '@nucleo/formato/fuso';
import { RELOGIO } from '@nucleo/formato/relogio';
import { Aplicacao } from '../../../../testes/montar';
import { textoDe } from '../../../../testes/texto';
import { ANTIGOS, RECENTES, URL_DO_HISTORICO, pagina } from '../../dados/testes/historico';
import { DIA, TAREFAS, URL_DAS_TAREFAS } from '../../dados/testes/tarefas';

const falha = { status: 500, statusText: 'Erro' };
const VAZIO = 'Nada concluído ainda';

describe('Histórico de tarefas', () => {
  let app: Aplicacao;

  const secoes = () => [...app.tela.querySelectorAll('app-historico-de-tarefas section')];
  const titulos = () => secoes().map((secao) => secao.querySelector('h2')?.textContent?.trim());
  const linhas = () => secoes().map((secao) => [...secao.querySelectorAll('li')].map(textoDe));
  const botao = (rotulo: string) =>
    [...app.tela.querySelectorAll('button')].find((b) => b.textContent?.trim() === rotulo);

  async function abrir(agora = new Date(`${DIA}T15:00:00Z`), fuso?: string): Promise<void> {
    app = new Aplicacao([
      { provide: RELOGIO, useValue: () => agora },
      ...(fuso ? [{ provide: FUSO, useValue: () => fuso }] : []),
    ]);
    app.abrir('/tarefas/historico');
    await app.comSessao();
  }

  async function responder(url: string, corpo: object): Promise<void> {
    (await app.chamada(url)).flush(corpo);
    await app.assentar();
  }

  async function falhar(url: string): Promise<void> {
    (await app.chamada(url)).flush(null, falha);
    await app.assentar();
  }

  async function comPagina(corpo: object): Promise<void> {
    await abrir();
    (await app.chamada(URL_DAS_TAREFAS)).flush(TAREFAS);
    await responder(URL_DO_HISTORICO, corpo);
  }

  async function clicar(rotulo: string): Promise<void> {
    botao(rotulo)!.click();
    await app.assentar();
  }

  it('CA2: agrupa por dia, do mais recente para o mais antigo, com a contagem e o tipo', async () => {
    await comPagina(pagina(RECENTES));

    expect(titulos()).toEqual([
      'Hoje, 27 de dezembro',
      'Sábado, 26 de dezembro',
      'Sexta, 25 de dezembro',
    ]);
    expect(secoes().map((s) => s.querySelector('.texto')?.textContent)).toEqual([
      '2 feitas',
      '2 feitas',
      '1 feita',
    ]);
    expect(linhas()[1]).toEqual(['Beber água Diária', 'Lavar o carro Avulsa']);
    expect(botao('Ver dias anteriores')).toBeUndefined();
  });

  it('CA2: um dia de outro ano diz o ano', async () => {
    await comPagina(pagina(ANTIGOS));

    expect(titulos()).toEqual(['Segunda, 21 de dezembro', 'Quarta, 31 de dezembro de 2025']);
  });

  it('o histórico é só consulta: a linha vem marcada e não pode ser mudada', async () => {
    await comPagina(pagina(RECENTES));

    const caixas = [...app.tela.querySelectorAll<HTMLInputElement>('li input')];
    expect(caixas).toHaveLength(5);
    expect(caixas.every((caixa) => caixa.checked && caixa.disabled)).toBe(true);
    expect(app.tela.querySelector('li label')).toBeNull();
  });

  it('CA3: percorre as páginas pelo cursor e chega a todos os dias, sem repetição nem falta', async () => {
    await comPagina(pagina(RECENTES, '2026-12-25'));

    await clicar('Ver dias anteriores');
    await clicar('Carregando…');
    const [pedido, ...repetidos] = app.http.match(`${URL_DO_HISTORICO}?antes=2026-12-25`);
    expect(repetidos).toHaveLength(0);
    pedido.flush(pagina(ANTIGOS.slice(0, 1), '2026-12-21'));
    await app.assentar();
    await clicar('Ver dias anteriores');
    await responder(`${URL_DO_HISTORICO}?antes=2026-12-21`, pagina(ANTIGOS.slice(1)));

    expect(titulos()).toEqual([
      'Hoje, 27 de dezembro',
      'Sábado, 26 de dezembro',
      'Sexta, 25 de dezembro',
      'Segunda, 21 de dezembro',
      'Quarta, 31 de dezembro de 2025',
    ]);
    expect(botao('Ver dias anteriores')).toBeUndefined();
  });

  it('CA3: se a próxima página falhar, mantém os dias e tenta o mesmo trecho de novo', async () => {
    await comPagina(pagina(RECENTES, '2026-12-25'));
    await clicar('Ver dias anteriores');
    await falhar(`${URL_DO_HISTORICO}?antes=2026-12-25`);

    expect(titulos()).toHaveLength(3);
    expect(app.texto).toContain('Não foi possível carregar os dias anteriores.');

    await clicar('Tentar de novo');
    await responder(`${URL_DO_HISTORICO}?antes=2026-12-25`, pagina(ANTIGOS));
    expect(titulos()).toHaveLength(5);
    expect(app.texto).not.toContain('Não foi possível');
  });

  it('CA5: carregando, não diz que o histórico está vazio', async () => {
    await abrir();

    expect(app.elemento('app-carregando-historico')).not.toBeNull();
    expect(app.texto).not.toContain(VAZIO);
  });

  it('CA5: sem conclusões, mostra o vazio', async () => {
    await comPagina(pagina([]));

    expect(app.texto).toContain(VAZIO);
    expect(app.elemento('app-carregando-historico')).toBeNull();
    expect(botao('Ver dias anteriores')).toBeUndefined();
  });

  it('CA5: na falha, mostra o erro, sem vazio, e "Tentar de novo" carrega', async () => {
    await abrir();
    (await app.chamada(URL_DAS_TAREFAS)).flush(TAREFAS);
    await falhar(URL_DO_HISTORICO);

    expect(app.elemento('[role="alert"]')?.textContent).toContain(
      'Não foi possível carregar o histórico',
    );
    expect(app.texto).not.toContain(VAZIO);

    await clicar('Tentar de novo');
    expect(app.elemento('app-carregando-historico')).not.toBeNull();
    (await app.chamada(URL_DAS_TAREFAS)).flush(TAREFAS);
    await responder(URL_DO_HISTORICO, pagina(RECENTES));
    expect(titulos()).toHaveLength(3);
  });

  it('sem o dia do servidor, o histórico aparece com o dia do aparelho', async () => {
    await abrir();
    await falhar(URL_DAS_TAREFAS);
    await responder(URL_DO_HISTORICO, pagina(RECENTES));

    expect(titulos()[0]).toBe('Hoje, 27 de dezembro');
  });

  it('sem o dia do servidor, o "hoje" do aparelho é o do fuso dele, não o de São Paulo', async () => {
    // 00h30 de 28/12 em São Paulo, ainda 22h30 de 27/12 em Nova York.
    await abrir(new Date('2026-12-28T03:30:00Z'), 'America/New_York');
    await falhar(URL_DAS_TAREFAS);
    await responder(URL_DO_HISTORICO, pagina(RECENTES));

    expect(titulos()[0]).toBe('Hoje, 27 de dezembro');
  });

  it('CA4: o "voltar" leva à tela Tarefas', async () => {
    await comPagina(pagina([]));

    const voltar = app.elemento('a[aria-label="Voltar a Tarefas"]');
    expect(voltar?.getAttribute('href')).toBe('/tarefas');
    voltar!.click();
    await app.assentar();
    expect(app.router.url).toBe('/tarefas');
  });

  it('CA1 e CA4: da tela Tarefas, "Histórico" abre o histórico e o "voltar" retorna', async () => {
    app = new Aplicacao([{ provide: RELOGIO, useValue: () => new Date(`${DIA}T15:00:00Z`) }]);
    app.abrir('/tarefas');
    await app.comSessao();
    await responder(URL_DAS_TAREFAS, TAREFAS);

    app.elemento('app-tarefas a[href="/tarefas/historico"]')!.click();
    await app.assentar();
    expect(app.router.url).toBe('/tarefas/historico');
    (await app.chamada(URL_DAS_TAREFAS)).flush(TAREFAS);
    await responder(URL_DO_HISTORICO, pagina(RECENTES));
    expect(titulos()).toHaveLength(3);

    app.elemento('a[aria-label="Voltar a Tarefas"]')!.click();
    await app.assentar();
    expect(app.router.url).toBe('/tarefas');
    expect(app.elemento('app-tarefas')).not.toBeNull();
    (await app.chamada(URL_DAS_TAREFAS)).flush(TAREFAS);
  });
});
