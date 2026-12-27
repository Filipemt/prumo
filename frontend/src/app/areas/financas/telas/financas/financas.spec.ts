import { abrirFinancas } from '../../testes/financas';
import {
  MES_PASSADO,
  MES_SEM_LANCAMENTOS,
  RESUMO,
  URL_DO_RESUMO,
  gasto,
  lancamento,
} from '../../dados/testes/resumo';
import { textoDe } from '../../../../testes/texto';

describe('Finanças: o resumo do mês', () => {
  afterEach(() => sessionStorage.clear());

  it('na primeira abertura, pede o resumo sem informar o mês', async () => {
    const { primeiro, titulo } = await abrirFinancas();

    expect(primeiro.request.urlWithParams).toBe(URL_DO_RESUMO);
    expect(titulo()).toBe('Finanças');
  });

  for (const larga of [true, false]) {
    const onde = larga ? 'computador' : 'celular';

    it(`CA1 (${onde}): mostra os saldos, o gasto do mês e o de hoje, como vieram`, async () => {
      const { responder, titulo, textoDos, texto } = await abrirFinancas('/financas', larga);

      await responder(RESUMO);

      expect(titulo()).toBe('Dezembro 2026');
      expect(textoDos('app-valor-em-dinheiro')).toEqual([
        'R$ 4.280 ,50',
        'R$ 12.500 ,00',
        'R$ 3.041 ,70',
      ]);
      expect(texto()).toContain('Em conta, sem o investido');
      expect(texto()).toContain('+ R$ 500,00 no mês');
      expect(texto()).toContain('Hoje: R$ 38,90');
    });

    it(`CA3 (${onde}): em mês passado não há linha "Hoje"`, async () => {
      const { responder, texto, titulo } = await abrirFinancas('/financas?mes=2026-11', larga);

      await responder(MES_PASSADO);

      expect(titulo()).toBe('Novembro 2026');
      expect(texto()).toContain('R$ 1.500 ,00');
      expect(texto()).not.toContain('Hoje');
    });
  }

  it('CA1: mostra as categorias com o percentual e o total recebidos', async () => {
    const { responder, textoDos } = await abrirFinancas();

    await responder(RESUMO);

    expect(textoDos('li[appBarraDeCategoria]')).toEqual([
      'Moradia 39% R$ 1.200,00',
      'Mercado 27% R$ 812,40',
      'Transporte 7% R$ 214,50',
    ]);
  });

  it('CA1: mostra os últimos lançamentos na ordem recebida, com "Ajustar" e o "Ver todos" no fim', async () => {
    const { responder, textoDos, tela, texto } = await abrirFinancas();

    await responder(RESUMO);

    expect(textoDos('li[appLinhaDeLancamento]')).toEqual([
      'Corrida de exemplo Transporte · 20 dez − 20,00',
      'Padaria Mercado · 20 dez − 18,90',
      'Aplicação de exemplo Investimento 19 dez − 500,00',
      'Salário de exemplo Receita 05 dez + 6.200,00',
    ]);
    expect(texto()).toContain('Ajustar saldo');
    // Troca de mês (2), o "Lançar" do cabeçalho, os dois "Ajustar" e um por linha.
    const botoes = [...tela().querySelectorAll('button')].map((botao) => textoDe(botao));
    expect(botoes.filter((rotulo) => rotulo === 'Lançar')).toHaveLength(1);
    expect(botoes).toHaveLength(9);
    // O único link é o da lista completa, no painel dela.
    expect([...tela().querySelectorAll('a')].map(textoDe)).toEqual(['Ver todos']);
    // 10021.5: como no board, o link fica no fim do painel e o cabeçalho traz o mês.
    const painel = tela().querySelector('section.lancamentos')!;
    expect(painel.lastElementChild!.textContent!.trim()).toBe('Ver todos');
    expect(painel.querySelector('app-cabecalho-do-painel a')).toBeNull();
    expect(textoDos('section.lancamentos app-cabecalho-do-painel .texto')).toEqual(['dezembro']);
    // O mês exibido vai sempre no link: a lista não o adivinha.
    expect(tela().querySelector('.lancamentos a')!.getAttribute('href')).toBe(
      '/financas/lancamentos?mes=2026-12',
    );
  });

  it('CA1: num mês passado, "Ver todos" leva o mês', async () => {
    const { responder, tela } = await abrirFinancas('/financas?mes=2026-11');

    await responder(MES_PASSADO);

    expect(tela().querySelector('.lancamentos a')!.getAttribute('href')).toBe(
      '/financas/lancamentos?mes=2026-11',
    );
  });

  it('CA4: a largura de cada barra é o `percentualDaMaior` recebido', async () => {
    const { responder, tela } = await abrirFinancas();
    const [moradia, mercado, transporte] = RESUMO.categorias;

    await responder({
      ...RESUMO,
      categorias: [moradia, mercado, { ...transporte, total: 9999, percentualDaMaior: 0 }],
    });

    const larguras = [...tela().querySelectorAll<HTMLElement>('.preenchimento')].map(
      (barra) => barra.style.width,
    );
    expect(larguras).toEqual(['100%', '68%', '0%']);
  });

  for (const [caso, item, linha, variante] of [
    ['gasto', gasto(1, 20, 'Feira'), 'Feira Mercado · 20 dez − 20,00', 'gasto'],
    [
      'receita',
      lancamento(1, 'RECEITA', 100, 100, 'Venda'),
      'Venda Receita 15 dez + 100,00',
      'receita',
    ],
    [
      'investimento',
      lancamento(1, 'INVESTIMENTO', 500, -500, 'Tesouro'),
      'Tesouro Investimento 15 dez − 500,00',
      'investimento',
    ],
    [
      'resgate',
      lancamento(1, 'RESGATE', 80, 80, 'Reserva'),
      'Reserva Resgate 15 dez + 80,00',
      'investimento',
    ],
    [
      'ajuste de saldo para menos',
      lancamento(1, 'AJUSTE_SALDO', -12, -12),
      'Ajuste de saldo Ajuste 15 dez − 12,00',
      'ajuste',
    ],
    [
      'ajuste de saldo para mais',
      lancamento(1, 'AJUSTE_SALDO', 32.1, 32.1),
      'Ajuste de saldo Ajuste 15 dez + 32,10',
      'ajuste',
    ],
    [
      'perda no investido, que não mexe no saldo',
      lancamento(1, 'AJUSTE_INVESTIDO', -30, 0),
      'Ajuste do saldo investido Ajuste 15 dez − 30,00',
      'ajuste',
    ],
    [
      'rendimento no investido, que não mexe no saldo',
      lancamento(1, 'AJUSTE_INVESTIDO', 45, 0),
      'Ajuste do saldo investido Ajuste 15 dez + 45,00',
      'ajuste',
    ],
  ] as const) {
    it(`CA5: ${caso} leva o sinal do efeito e a variante da linha`, async () => {
      const { responder, textoDos, tela } = await abrirFinancas();

      await responder({ ...RESUMO, ultimosLancamentos: [item] });

      expect(textoDos('li[appLinhaDeLancamento]')).toEqual([linha]);
      expect(tela().querySelector('li[appLinhaDeLancamento]')!.className).toContain(variante);
    });
  }

  it('o gasto não tem etiqueta', async () => {
    const { responder, tela } = await abrirFinancas();

    await responder({ ...RESUMO, ultimosLancamentos: [gasto(1, 20, 'Feira')] });

    expect(tela().querySelectorAll('li[appLinhaDeLancamento]')).toHaveLength(1);
    expect(tela().querySelector('li[appLinhaDeLancamento] app-etiqueta')).toBeNull();
  });

  for (const [item, linha] of [
    [gasto(1, 9, '', 'Restaurante'), 'Restaurante 20 dez − 9,00'],
    [lancamento(1, 'RECEITA', 9, 9), 'Receita Receita 15 dez + 9,00'],
    [lancamento(1, 'INVESTIMENTO', 9, -9), 'Investimento Investimento 15 dez − 9,00'],
    [lancamento(1, 'RESGATE', 9, 9), 'Resgate Resgate 15 dez + 9,00'],
  ] as const) {
    it(`CA6: ${item.tipo} sem descrição mostra a categoria ou o tipo`, async () => {
      const { responder, textoDos } = await abrirFinancas();

      await responder({ ...RESUMO, ultimosLancamentos: [item] });

      expect(textoDos('li[appLinhaDeLancamento]')).toEqual([linha]);
    });
  }

  it('o investido no mês pode ser negativo ou zero', async () => {
    const { responder, texto } = await abrirFinancas();

    await responder({ ...RESUMO, investidoNoMes: -80 });

    expect(texto()).toContain('− R$ 80,00 no mês');
  });

  it('sem nenhum lançamento, o vazio oferece o primeiro; em mês vazio, não', async () => {
    const sem = await abrirFinancas();
    await sem.responder({ ...MES_SEM_LANCAMENTOS, mes: '2026-12', primeiroMes: null });
    expect(textoDe(sem.tela().querySelector('app-estado-vazio button'))).toBe(
      'Fazer o primeiro lançamento',
    );

    const com = await abrirFinancas('/financas?mes=2026-11');
    await com.responder(MES_SEM_LANCAMENTOS);
    expect(com.tela().querySelector('app-estado-vazio button')).toBeNull();
  });

  it('CA8: mês sem lançamentos mostra os saldos reais e o vazio só na lista', async () => {
    const { responder, textoDos, tela, texto } = await abrirFinancas('/financas?mes=2026-11');

    await responder(MES_SEM_LANCAMENTOS);

    expect(textoDos('app-valor-em-dinheiro')[0]).toBe('R$ 3.900 ,00');
    expect(texto()).toContain('Nada aplicado no mês');
    expect(tela().querySelectorAll('app-estado-vazio')).toHaveLength(1);
    expect(textoDe(tela().querySelector('app-estado-vazio h2'))).toBe(
      'Nenhum lançamento em novembro',
    );
    expect(tela().querySelectorAll('li')).toHaveLength(0);
  });

  it('com lançamentos e nenhum gasto, só o painel de categorias fica vazio', async () => {
    const { responder, textoDos, tela } = await abrirFinancas();

    await responder({ ...RESUMO, gastoDoMes: 0, categorias: [] });

    expect(textoDos('app-vazio-compacto')).toEqual(['Nenhum gasto em dezembro']);
    expect(tela().querySelector('app-estado-vazio')).toBeNull();
    expect(tela().querySelectorAll('li[appLinhaDeLancamento]')).toHaveLength(4);
  });

  it('a descrição é texto, nunca HTML, e nada vai para o navegador', async () => {
    const { responder, texto, tela } = await abrirFinancas();
    const descricao = '<img src=x onerror=alert(1)>';

    await responder({ ...RESUMO, ultimosLancamentos: [gasto(1, 9, descricao)] });

    expect(texto()).toContain(descricao);
    expect(tela().querySelector('img')).toBeNull();
    expect(JSON.stringify([localStorage, sessionStorage])).not.toMatch(/img|4280|38\.9/);
  });
});
