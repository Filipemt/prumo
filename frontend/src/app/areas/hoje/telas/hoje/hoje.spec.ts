import { Aplicacao } from '../../../../testes/montar';
import { URL_DO_RESUMO } from '@areas/financas/dados/testes/resumo';
import { textoDe } from '../../../../testes/texto';
import { RELOGIO } from '@nucleo/formato/relogio';

/** 22/12/2026, terça, às 9h em São Paulo. */
const DE_MANHA = new Date('2026-12-22T09:00:00-03:00');

async function abrirHoje(agora = DE_MANHA, url = '/'): Promise<Aplicacao> {
  const app = new Aplicacao([{ provide: RELOGIO, useValue: () => agora }]);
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

  it('CA2: vejo a data de São Paulo e a saudação do horário', async () => {
    // Longe da data em que o teste roda, para o relógio real não passar por injetado.
    const app = await abrirHoje(new Date('2027-03-01T01:30:00Z'));

    expect(textoDe(app.elemento('app-cabecalho-de-tela .rotulo'))).toBe('domingo, 28 de fevereiro');
    expect(textoDe(app.elemento('h1'))).toBe('Boa noite.');
  });

  it('CA2: vejo os painéis Agenda, Tarefas, Treino e Dinheiro', async () => {
    const app = await abrirHoje();

    expect(paineis(app).map((painel) => textoDe(painel.querySelector('h2')))).toEqual([
      'Agenda',
      'Tarefas',
      'Treino de hoje',
      'Dinheiro',
    ]);
  });

  it('CA3: área sem dados mostra "Em breve", sem números nem ações, exceto o acesso a Tarefas', async () => {
    const app = await abrirHoje();
    const semDados = paineis(app).slice(0, 3);

    expect(semDados.map(textoDe)).toEqual([
      'Agenda Em breve',
      'Tarefas Ver tarefas Em breve',
      'Treino de hoje Em breve',
    ]);
    const acoes = semDados.flatMap((painel) => [
      ...painel.querySelectorAll('a, button, input, select, textarea, [tabindex]'),
    ]);
    expect(acoes.map((acao) => acao.getAttribute('href'))).toEqual(['/tarefas']);
  });

  it('CA5: o acesso do painel Tarefas leva à rota de Tarefas', async () => {
    const app = await abrirHoje();

    app.elemento<HTMLAnchorElement>('[appPainel] a[href="/tarefas"]')!.click();
    (await app.chamada('/api/auth/me')).flush({ nome: 'x', email: 'x@example.com' });
    await app.assentar();

    expect(app.router.url).toBe('/tarefas');
  });

  it('a única chamada dos painéis é o resumo financeiro', async () => {
    const app = await abrirHoje();

    expect(app.http.match(() => true).map((p) => p.request.url)).toEqual([URL_DO_RESUMO]);
  });
});
