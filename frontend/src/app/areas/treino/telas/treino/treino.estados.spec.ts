import { SEMANA, URL_DAS_FICHAS, URL_DA_SEMANA } from '../../dados/testes/treino';
import { URL_DE_HOJE, abrirTreinoDoDia, hoje } from '../../testes/treino-do-dia';

describe('Treino: estados e antes de iniciar', () => {
  it('CA9: carregando não mostra vazio, descanso nem exercícios', async () => {
    const t = await abrirTreinoDoDia();

    expect(t.texto()).toContain('Carregando treino');
    expect(t.texto()).not.toContain('Nenhuma ficha');
    expect(t.texto()).not.toContain('descanso');
    expect(t.linhas()).toHaveLength(0);
  });

  it('CA9: falha mostra o erro com "Tentar de novo", nunca vazio', async () => {
    const t = await abrirTreinoDoDia();
    await t.app.chamada(URL_DAS_FICHAS);
    await t.app.chamada(URL_DA_SEMANA);
    await t.falhar(URL_DE_HOJE);

    expect(t.texto()).toContain('Não foi possível carregar seu treino');
    expect(t.texto()).not.toContain('Nenhuma ficha');

    await t.acionar(t.botao('Tentar de novo'));
    await t.carregar();
    expect(t.titulo()).toBe('Treino A');
  });

  it('CA9: sem nenhuma ficha, convida a criar a primeira', async () => {
    const t = await abrirTreinoDoDia();
    await t.carregar(hoje({ ficha: null }), []);

    expect(t.texto()).toContain('Nenhuma ficha cadastrada');
    await t.acionar(t.botao('Criar primeira ficha'));
    expect(t.app.router.url).toBe('/treino/fichas/nova');
  });

  it('CA1: dia com ficha mostra exercícios, séries, descanso, última carga e as ações', async () => {
    const t = await abrirTreinoDoDia();
    await t.carregar();

    expect(t.titulo()).toBe('Treino A');
    expect(t.texto()).toContain('Peito e tríceps');
    expect(t.texto()).toContain('domingo');
    expect(t.linhas()[0].textContent).toContain('4 × 10 · descanso 90 s');
    expect(t.linhas()[0].textContent).toContain('Última vez: 80 kg');
    expect(t.linhas()[1].textContent).not.toContain('Última vez');
    expect(t.linhas()[2].textContent).toContain('Peso do corpo');
    expect(t.botao('Trocar ficha')).toBeDefined();
    expect(t.botao('Iniciar treino')).toBeDefined();
    expect(t.app.tela.querySelector('main input')).toBeNull();
    expect(t.texto()).not.toMatch(/\d+ ?min\b/);
  });

  it('CA1: "Trocar ficha" mostra a escolhida com a última carga, antes de iniciar', async () => {
    const t = await abrirTreinoDoDia();
    await t.carregar();
    await t.acionar(t.botao('Trocar ficha'));
    const [, treinoB] = t.folha()!.querySelectorAll<HTMLElement>('app-opcao-de-ficha button');
    await t.acionar(treinoB);
    await t.acionar(t.botao('Usar Treino B'));

    expect(t.folha()).not.toBeNull();
    await t.responder('/api/treino/exercicios/14/ultima-carga', { carga: 40 });
    expect(t.folha()).toBeNull();
    expect(t.titulo()).toBe('Treino B');
    expect(t.linhas()[0].textContent).toContain('Última vez: 40 kg');
  });

  it('CA2: dia sem ficha é descanso e dá para treinar com uma escolhida', async () => {
    const t = await abrirTreinoDoDia();
    await t.carregar(hoje({ ficha: null }));

    expect(t.titulo()).toBe('Dia de descanso');
    expect(t.texto()).toContain('Nenhuma ficha para domingo');
    expect(t.texto()).toContain('segunda e domingo');
    const [, treinoB] = t.app.tela.querySelectorAll<HTMLElement>('app-opcao-de-ficha button');
    await t.acionar(treinoB);
    await t.acionar(t.botao('Iniciar Treino B'));
    const pedido = await t.app.chamada('/api/treino/sessoes');
    expect(pedido.request.body).toEqual({ fichaId: SEMANA.dias[2].ficha!.id });
  });
});
