import { Aplicacao } from '@testes/montar';
import { URL_DA_SITUACAO } from '@areas/agenda/dados/testes/eventos';
import { URL_DO_RESUMO } from '@areas/financas/dados/testes/resumo';
import { URL_DAS_TAREFAS } from '@areas/tarefas/dados/testes/tarefas';
import { URL_DE_HOJE } from '@areas/treino/dados/testes/sessao';
import { URL_DAS_FICHAS, URL_DA_SEMANA } from '@areas/treino/dados/testes/treino';
import { textoDe } from '@testes/texto';
import { FUSO } from '@nucleo/formato/fuso';
import { RELOGIO } from '@nucleo/formato/relogio';

/** 22/12/2026, terça, às 9h em São Paulo. */
const DE_MANHA = new Date('2026-12-22T09:00:00-03:00');

async function abrirHoje(agora = DE_MANHA, url = '/', fuso?: string): Promise<Aplicacao> {
  const app = new Aplicacao([
    { provide: RELOGIO, useValue: () => agora },
    ...(fuso ? [{ provide: FUSO, useValue: () => fuso }] : []),
  ]);
  app.abrir(url);
  await app.comSessao();
  return app;
}

const paineis = (app: Aplicacao) => [
  ...app.tela.querySelectorAll<HTMLElement>('[appPainel].da-tela'),
];
describe('Hoje', () => {
  afterEach(() => sessionStorage.clear());

  it('CA1: quando o login termina, sem outra rota pedida, vejo Hoje', async () => {
    const app = await abrirHoje(DE_MANHA, '/entrar');

    expect(app.router.url).toBe('/');
    expect(app.elemento('app-hoje')).not.toBeNull();
  });

  it('CA2: vejo a data e a saudação do horário do fuso do aparelho', async () => {
    // Longe da data em que o teste roda, para o relógio real não passar por injetado.
    const app = await abrirHoje(new Date('2027-03-01T01:30:00Z'));

    expect(textoDe(app.elemento('app-cabecalho-de-tela .rotulo'))).toBe('domingo, 28 de fevereiro');
    expect(textoDe(app.elemento('h1'))).toBe('Boa noite, Usuário.');
  });

  // 00h30 do dia 30 em São Paulo, 22h30 do dia 29 em Nova York, 12h30 do dia 30 em Tóquio.
  const SP_JA_NO_30 = new Date('2026-12-30T03:30:00Z');

  for (const [fuso, data, saudacao] of [
    ['America/Sao_Paulo', 'quarta-feira, 30 de dezembro', 'Boa noite, Usuário.'],
    ['America/New_York', 'terça-feira, 29 de dezembro', 'Boa noite, Usuário.'],
    ['Asia/Tokyo', 'quarta-feira, 30 de dezembro', 'Boa tarde, Usuário.'],
  ]) {
    it(`CA2: com o aparelho em ${fuso}, vejo "${data}" quando em São Paulo é 00h30 do dia 30`, async () => {
      const app = await abrirHoje(SP_JA_NO_30, '/', fuso);

      expect(textoDe(app.elemento('app-cabecalho-de-tela .rotulo'))).toBe(data);
      expect(textoDe(app.elemento('h1'))).toBe(saudacao);
    });
  }

  it('CA2: vejo os painéis Agenda, Tarefas, Treino e Dinheiro', async () => {
    const app = await abrirHoje();

    expect(paineis(app).map((painel) => textoDe(painel.querySelector('h2')))).toEqual([
      'Agenda',
      'Tarefas',
      'Treino de hoje',
      'Dinheiro',
    ]);
  });

  it('CA3: com todas as áreas entregues, nenhum painel mostra "Em breve"', async () => {
    const app = await abrirHoje();

    expect(paineis(app).map(textoDe).join(' ')).not.toContain('Em breve');
  });

  it('CA5: o acesso do painel Tarefas leva à rota de Tarefas', async () => {
    const app = await abrirHoje();

    app.elemento<HTMLAnchorElement>('[appPainel] a[href="/tarefas"]')!.click();
    (await app.chamada('/api/auth/me')).flush({ nome: 'x', email: 'x@example.com' });
    await app.assentar();

    expect(app.router.url).toBe('/tarefas');
  });

  it('toda chamada da aplicação diz o fuso do aparelho no cabeçalho X-Fuso', async () => {
    const app = await abrirHoje(DE_MANHA, '/', 'America/New_York');

    const pedidos = app.http.match(() => true);

    expect(pedidos.length).toBeGreaterThan(0);
    expect(pedidos.map((p) => p.request.headers.get('X-Fuso'))).toEqual(
      pedidos.map(() => 'America/New_York'),
    );
  });

  it('as únicas chamadas dos painéis são tarefas, conexão da agenda, treino e resumo', async () => {
    const app = await abrirHoje();

    expect(app.http.match(() => true).map((p) => p.request.url)).toEqual([
      URL_DAS_TAREFAS,
      URL_DA_SITUACAO,
      URL_DE_HOJE,
      URL_DAS_FICHAS,
      URL_DA_SEMANA,
      URL_DO_RESUMO,
    ]);
  });
});
