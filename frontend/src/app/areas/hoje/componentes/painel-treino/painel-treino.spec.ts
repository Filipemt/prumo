import { URL_DO_RESUMO } from '@areas/financas/dados/testes/resumo';
import { URL_DAS_TAREFAS } from '@areas/tarefas/dados/testes/tarefas';
import {
  CONCLUIDO,
  URL_DAS_SESSOES,
  URL_DE_HOJE,
  exercicioDoTreino,
  hoje,
  treino,
} from '@areas/treino/dados/testes/sessao';
import { FICHAS, URL_DAS_FICHAS, URL_DA_SEMANA } from '@areas/treino/dados/testes/treino';
import { FUSO } from '@nucleo/formato/fuso';
import { textoDe } from '@testes/texto';
import { abrirHojeComTreino } from '../../testes/treino';

const DESCANSO = /descanso|nenhum/i;
const INDISPONIVEL = { status: 500, statusText: 'Falha' };

describe('Hoje: painel Treino de hoje', () => {
  afterEach(() => sessionStorage.clear());

  const linhas = (painel: HTMLElement) =>
    [...painel.querySelectorAll('li[appLinhaDeDetalhe]')].map((linha) =>
      [...linha.querySelectorAll('span')].map(textoDe),
    );

  it('CA1: mostra a ficha do dia e os exercícios com a última carga, sem "Em breve"', async () => {
    const { painel, texto, carregar, botao } = await abrirHojeComTreino();

    await carregar();

    expect(texto()).toContain('Treino A Peito e tríceps Última carga');
    expect(linhas(painel())).toEqual([
      ['Supino reto', '4×10 · 80 kg'],
      ['Crucifixo', '3×12'],
      ['Mergulho no banco', '3×12 · peso do corpo'],
    ]);
    expect(botao('Iniciar treino')).toBeDefined();
    expect(texto()).not.toContain('Em breve');
    expect(texto()).not.toContain('min');
  });

  it('CA2: "Iniciar treino" começa a sessão da ficha do dia e abre a tela Treino', async () => {
    const { app, botao, acionar, carregar } = await abrirHojeComTreino();
    await carregar();

    await acionar(botao('Iniciar treino'));
    const pedido = await app.chamada(URL_DAS_SESSOES);
    expect(pedido.request.body).toEqual({ fichaId: 1 });
    expect(app.router.url).toBe('/');
    pedido.flush(treino());
    (await app.chamada('/api/auth/me')).flush({ nome: 'x', email: 'x@example.com' });
    await app.assentar();

    expect(app.router.url).toBe('/treino');
  });

  it('CA2: com o pedido em curso, um segundo toque não inicia outro treino', async () => {
    const { app, botao, acionar, carregar } = await abrirHojeComTreino();
    await carregar();

    await acionar(botao('Iniciar treino'));
    expect(botao('Iniciando…').getAttribute('aria-disabled')).toBe('true');
    await acionar(botao('Iniciando…'));

    expect(app.http.match(URL_DAS_SESSOES)).toHaveLength(1);
  });

  it('CA2: se não der para iniciar, aviso no painel e continuo em Hoje', async () => {
    const { app, texto, botao, acionar, carregar } = await abrirHojeComTreino();
    await carregar();
    await acionar(botao('Iniciar treino'));

    (await app.chamada(URL_DAS_SESSOES)).flush(null, INDISPONIVEL);
    await app.assentar();
    await carregar();

    expect(app.router.url).toBe('/');
    expect(texto()).toContain('Não foi possível iniciar o treino');
    expect(botao('Iniciar treino')).toBeDefined();
  });

  it('CA2: se saio de Hoje antes da resposta, ela não me puxa para o Treino', async () => {
    const { app, botao, acionar, carregar } = await abrirHojeComTreino();
    await carregar();
    await acionar(botao('Iniciar treino'));
    const pedido = await app.chamada(URL_DAS_SESSOES);
    app.abrir('/tarefas');
    (await app.chamada('/api/auth/me')).flush({ nome: 'x', email: 'x@example.com' });
    await app.assentar();

    expect(pedido.cancelled).toBe(false);
    pedido.flush(treino());
    await app.assentar();

    expect(app.router.url).toBe('/tarefas');
  });

  it('CA2: com a saída ainda em curso, a resposta não me puxa para o Treino', async () => {
    const { app, botao, acionar, carregar } = await abrirHojeComTreino();
    await carregar();
    await acionar(botao('Iniciar treino'));
    const pedido = await app.chamada(URL_DAS_SESSOES);

    // Sem esperar nada entre os dois: a tela pedida ainda está sendo carregada.
    app.abrir('/tarefas');
    pedido.flush(treino());
    (await app.chamada('/api/auth/me')).flush({ nome: 'x', email: 'x@example.com' });
    await app.assentar();

    expect(app.router.url).toBe('/tarefas');
  });

  it('CA2: se saio e volto antes da resposta, o painel mostra o treino iniciado', async () => {
    const { app, texto, botao, acionar, carregar, responder } = await abrirHojeComTreino();
    await carregar();
    await acionar(botao('Iniciar treino'));
    const pedido = await app.chamada(URL_DAS_SESSOES);
    for (const url of ['/tarefas', '/']) {
      app.abrir(url);
      (await app.chamada('/api/auth/me')).flush({ nome: 'x', email: 'x@example.com' });
      await app.assentar();
    }
    await carregar();

    pedido.flush(treino());
    await app.assentar();
    await responder(URL_DE_HOJE, hoje({ treinos: [treino()] }));
    await responder(URL_DAS_FICHAS, { fichas: FICHAS });
    await responder(URL_DA_SEMANA, { dias: [] });

    expect(texto()).toContain('Em andamento');
  });

  it('CA3: em andamento, mostra o estado, o progresso e leva ao Treino', async () => {
    const { painel, texto, botao, carregar } = await abrirHojeComTreino();
    const exercicios = [exercicioDoTreino(1, { feito: true }), exercicioDoTreino(2)];

    await carregar(hoje({ treinos: [treino({ exercicios })] }));

    expect(texto()).toContain('Treino A Em andamento · iniciado às 23:00');
    expect(textoDe(painel().querySelector('app-barra-de-progresso'))).toBe('Feitos 1 de 2');
    expect(botao('Continuar treino').getAttribute('href')).toBe('/treino');
    expect(botao('Iniciar treino')).toBeUndefined();
  });

  it('CA3: as horas são as do fuso do aparelho, e não as de São Paulo', async () => {
    const tela = await abrirHojeComTreino([{ provide: FUSO, useValue: () => 'Asia/Tokyo' }]);
    await tela.carregar(hoje({ treinos: [treino()] }));
    expect(tela.texto()).toContain('Em andamento · iniciado às 11:00');

    const outra = await abrirHojeComTreino([{ provide: FUSO, useValue: () => 'Asia/Tokyo' }]);
    await outra.carregar(hoje({ treinos: [CONCLUIDO] }));
    expect(outra.texto()).toContain('Concluído · 11:00 – 11:20 · 20 min');
  });

  it('CA3: concluído hoje, mostra o horário e a duração e leva ao Treino', async () => {
    const { texto, botao, carregar } = await abrirHojeComTreino();

    await carregar(hoje({ treinos: [CONCLUIDO] }));

    expect(texto()).toContain('Treino A Concluído · 23:00 – 23:20 · 20 min');
    expect(botao('Ver treino').getAttribute('href')).toBe('/treino');
    expect(botao('Iniciar treino')).toBeUndefined();
  });

  for (const [caso, fichas] of [
    ['dia sem ficha', FICHAS],
    ['nenhuma ficha cadastrada', []],
  ] as const) {
    it(`CA4: ${caso} é descanso, sem ações`, async () => {
      const { painel, texto, carregar } = await abrirHojeComTreino();

      await carregar(hoje({ ficha: null }), [...fichas]);

      expect(texto()).toContain('Dia de descanso Nenhuma ficha para hoje');
      expect(painel().querySelector('a, button')).toBeNull();
    });
  }

  it('CA4: carregando, só o esqueleto e o anúncio', async () => {
    const { painel, texto } = await abrirHojeComTreino();

    expect(painel().querySelectorAll('app-esqueleto')).toHaveLength(5);
    expect(textoDe(painel().querySelector('[role=status]'))).toBe('Carregando Treino de hoje');
    expect(texto()).not.toMatch(DESCANSO);
    expect(painel().querySelector('a, button')).toBeNull();
  });

  it('CA4: com falha, "Tentar de novo" repete só o treino', async () => {
    const { app, painel, texto, botao, acionar, carregar } = await abrirHojeComTreino();
    const outros = () =>
      ['tarefas', 'dinheiro', 'agenda'].map((a) => textoDe(app.elemento(`section.${a}`)));
    const antes = outros();

    (await app.chamada(URL_DE_HOJE)).flush(null, INDISPONIVEL);
    await app.assentar();

    expect(texto()).toContain('Não foi possível carregar');
    expect(texto()).not.toMatch(DESCANSO);
    expect(painel().querySelector('app-esqueleto')).toBeNull();
    expect(outros()).toEqual(antes);
    app.http.match(() => true);

    await acionar(botao('Tentar de novo'));
    app.http.expectNone(URL_DAS_TAREFAS);
    app.http.expectNone(URL_DO_RESUMO);
    expect(painel().querySelector('app-esqueleto')).not.toBeNull();
    await carregar();

    expect(texto()).toContain('Treino A');
    expect(outros()).toEqual(antes);
  });

  it('CA5: concluir um treino não muda o "Feito hoje"', async () => {
    const { app, carregar } = await abrirHojeComTreino();
    const progresso = () => textoDe(app.elemento('app-cabecalho-de-tela app-barra-de-progresso'));
    const antes = progresso();

    await carregar(hoje({ treinos: [CONCLUIDO] }));

    expect(antes).toBe('Feito hoje 1 de 5');
    expect(progresso()).toBe(antes);
  });
});
