import { textoDe } from '../../../../testes/texto';
import { abrirAjuste, URL_DOS_AJUSTES } from '../../testes/ajuste';
import { abrirComLancamentos } from '../../testes/formulario';
import { MES_PASSADO, MES_SEM_LANCAMENTOS, RESUMO, URL_DO_RESUMO } from '../../dados/testes/resumo';
import { abrirFinancas } from '../../testes/financas';

const AJUSTADO = { lancamento: { id: 57 }, totais: {} };
const SEM_DIFERENCA = { lancamento: null, totais: {} };
/** O `Intl` separa o "R$" com espaço inseparável. */
const corrido = (texto: string) => texto.replace(/\s+/g, ' ');

describe('Finanças: ajustar o saldo e o saldo investido', () => {
  afterEach(() => sessionStorage.clear());

  for (const telaLarga of [true, false]) {
    const em = telaLarga ? 'no computador' : 'no celular';
    for (const [qual, titulo, atual] of [
      ['Ajustar saldo', 'Ajustar saldo', 'Saldo atual: R$ 4.280,50.'],
      [
        'Ajustar saldo investido',
        'Ajustar saldo investido',
        'Saldo investido atual: R$ 12.500,00.',
      ],
    ] as const) {
      it(`CA1: ${em}, "${qual}" mostra o valor atual e pede o valor real`, async () => {
        const f = await abrirAjuste(qual, { telaLarga });

        expect(textoDe(f.dialogo()!.querySelector('h2'))).toBe(titulo);
        expect(corrido(textoDe(f.dialogo()!.querySelector('#folha-texto')))).toContain(atual);
        expect(f.campo('valorReal').value).toBe('');
        expect(document.activeElement).toBe(f.campo('valorReal'));
      });
    }
  }

  for (const [qual, tipo, confirmacao] of [
    ['Ajustar saldo', 'AJUSTE_SALDO', 'Saldo ajustado'],
    ['Ajustar saldo investido', 'AJUSTE_INVESTIDO', 'Saldo investido ajustado'],
  ] as const) {
    it(`CA2: ${qual} grava e mostra os valores novos vindos da API`, async () => {
      const f = await abrirAjuste(qual);
      await f.preencher({ valorReal: '1.000,10' });

      await f.salvar();

      const [envio] = f.ajustes();
      expect(envio.request.method).toBe('POST');
      expect(envio.request.body).toEqual({ tipo, valorReal: 1000.1 });
      envio.flush(AJUSTADO, { status: 201, statusText: 'Created' });
      await f.app.assentar();
      expect(f.dialogo()).toBeNull();
      // Os valores da tela são os do resumo novo, não os digitados.
      (await f.app.chamada(URL_DO_RESUMO)).flush({ ...RESUMO, saldo: 77, saldoInvestido: 88 });
      await f.app.assentar();
      expect(f.texto()).toContain('R$ 77 ,00');
      expect(f.texto()).toContain('R$ 88 ,00');
      expect(f.anuncio()).toBe(confirmacao);
    });
  }

  it('CA3: valor igual ao atual avisa que nada foi criado', async () => {
    const f = await abrirAjuste('Ajustar saldo');
    await f.preencher({ valorReal: '4.280,50' });
    await f.salvar();

    f.ajustes()[0].flush(SEM_DIFERENCA);
    await f.app.assentar();

    expect(f.dialogo()).not.toBeNull();
    expect(textoDe(f.dialogo()!.querySelector('h2'))).toBe('Nada a ajustar');
    expect(corrido(textoDe(f.dialogo()!.querySelector('#folha-texto')))).toBe(
      'O saldo já é R$ 4.280,50. Nenhum ajuste foi criado.',
    );
    expect(f.dialogo()!.querySelector('input')).toBeNull();
    expect(document.activeElement).toBe(f.botaoDe('Fechar'));
    await f.acionar(f.botaoDe('Fechar'));
    expect(f.dialogo()).toBeNull();
  });

  for (const [digitado, valorReal] of [
    ['-1.234,56', -1234.56],
    ['−10', -10],
    ['-R$ 2,50', -2.5],
    ['0', 0],
    ['-0', 0],
  ] as const) {
    it(`CA4: o saldo aceita "${digitado}"`, async () => {
      const f = await abrirAjuste('Ajustar saldo');
      await f.preencher({ valorReal: digitado });

      await f.salvar();

      expect(f.ajustes()[0].request.body).toEqual({ tipo: 'AJUSTE_SALDO', valorReal });
    });
  }

  for (const digitado of ['-1', '−0,01', '-R$ 5']) {
    it(`CA4: o saldo investido recusa "${digitado}" no campo`, async () => {
      const f = await abrirAjuste('Ajustar saldo investido');
      await f.preencher({ valorReal: digitado });

      await f.salvar();

      expect(f.ajustes()).toHaveLength(0);
      expect(f.erroDe('valorReal')).toBe('O saldo investido não pode ser negativo.');
      expect(f.campo('valorReal').value).toBe(digitado);
      expect(document.activeElement).toBe(f.campo('valorReal'));
    });
  }

  it('CA4: o saldo investido aceita zero', async () => {
    const f = await abrirAjuste('Ajustar saldo investido');
    await f.preencher({ valorReal: '0,00' });

    await f.salvar();

    expect(f.ajustes()[0].request.body).toEqual({ tipo: 'AJUSTE_INVESTIDO', valorReal: 0 });
  });

  it('o teclado do saldo tem o sinal de menos; o do investido é o numérico', async () => {
    const saldo = await abrirAjuste('Ajustar saldo');
    expect(saldo.campo('valorReal').getAttribute('inputmode')).toBe('text');

    const investido = await abrirAjuste('Ajustar saldo investido');
    expect(investido.campo('valorReal').getAttribute('inputmode')).toBe('decimal');
  });

  it('a recusa da API aparece no campo', async () => {
    const f = await abrirAjuste('Ajustar saldo');
    await f.preencher({ valorReal: '1' });
    await f.salvar();

    const mensagem = 'A diferença para o valor atual passa do limite de um lançamento.';
    f.ajustes()[0].flush(
      { erros: { valorReal: mensagem } },
      { status: 400, statusText: 'Bad Request' },
    );
    await f.app.assentar();

    expect(f.erroDe('valorReal')).toBe(mensagem);
    expect(f.dialogo()!.querySelector('app-alerta')).toBeNull();
  });

  for (const telaLarga of [true, false]) {
    it(`CA5: num mês passado, ${telaLarga ? 'no computador' : 'no celular'}, não há como ajustar`, async () => {
      const f = await abrirFinancas('/financas?mes=2026-11', telaLarga);

      await f.responder(MES_PASSADO);

      expect(f.texto()).not.toContain('Ajustar');
      expect(f.tela().querySelector('[aria-label^="Ajustar"]')).toBeNull();
    });
  }

  it('CA5: num mês passado sem lançamentos, a dica de ajustar não aparece', async () => {
    const f = await abrirFinancas('/financas?mes=2026-11');

    await f.responder({ ...MES_SEM_LANCAMENTOS, primeiroMes: null });

    expect(f.texto()).not.toContain('Ajustar');
  });

  for (const telaLarga of [true, false]) {
    const em = telaLarga ? 'no computador' : 'no celular';
    it(`CA5: ${em}, mudar o mês com a folha do ajuste aberta a fecha`, async () => {
      const f = await abrirAjuste('Ajustar saldo', { telaLarga });

      f.app.abrir('/financas?mes=2026-11');
      await f.app.assentar();

      // Antes mesmo da resposta: o "valor atual" nunca chega a ser o de outro mês.
      expect(f.dialogo()).toBeNull();
      (await f.app.chamada(`${URL_DO_RESUMO}?mes=2026-11`)).flush(MES_PASSADO);
      await f.app.assentar();
      expect(f.dialogo()).toBeNull();
      expect(document.activeElement).toBe(f.tela().querySelector('h1'));
    });
  }

  it('sem nenhum lançamento, o vazio também leva ao ajuste do saldo', async () => {
    const f = await abrirFinancas();
    await f.responder({
      ...RESUMO,
      primeiroMes: null,
      saldo: 0,
      categorias: [],
      ultimosLancamentos: [],
    });
    const vazio = f.tela().querySelector('app-estado-vazio')!;
    expect(textoDe(vazio)).toContain('Já tem dinheiro na conta?');

    vazio.querySelector<HTMLButtonElement>('.dica button')!.click();
    await f.app.assentar();

    expect(textoDe(f.tela().querySelector('dialog h2'))).toBe('Ajustar saldo');
  });

  for (const status of [0, 500]) {
    it(`CA8: com a falha ${status}, mostra o erro, mantém o digitado e deixa tentar de novo`, async () => {
      const f = await abrirAjuste('Ajustar saldo');
      await f.preencher({ valorReal: '10,00' });
      await f.salvar();

      f.ajustes()[0].flush(null, { status, statusText: 'Falha' });
      await f.app.assentar();

      expect(textoDe(f.dialogo()!.querySelector('app-alerta'))).toContain(
        'Não houve confirmação ao salvar.',
      );
      expect(f.campo('valorReal').value).toBe('10,00');
      await f.salvar();
      expect(f.ajustes()[0].request.body).toEqual({ tipo: 'AJUSTE_SALDO', valorReal: 10 });
    });
  }

  it('CA8: repetir o que ficou sem resposta e já estava gravado conta como ajustado', async () => {
    const f = await abrirAjuste('Ajustar saldo');
    await f.preencher({ valorReal: '10' });
    await f.salvar();
    f.ajustes()[0].flush(null, { status: 500, statusText: 'Falha' });
    await f.app.assentar();
    await f.salvar();

    f.ajustes()[0].flush(SEM_DIFERENCA);
    await f.app.assentar();

    expect(f.dialogo()).toBeNull();
    expect(f.anuncio()).toBe('Saldo ajustado');
  });

  for (const [caso, primeiro, segundo] of [
    ['com outro valor, igual ao atual', '10', '4.280,50'],
    ['com o mesmo valor, que já era o atual', '4.280,50', '4.280,50'],
    ['com um valor que não é o do envio sem resposta', '10', '20'],
  ] as const) {
    it(`CA3: depois de um envio sem resposta, repetir ${caso} avisa que nada foi criado`, async () => {
      const f = await abrirAjuste('Ajustar saldo');
      await f.preencher({ valorReal: primeiro });
      await f.salvar();
      f.ajustes()[0].flush(null, { status: 500, statusText: 'Falha' });
      await f.app.assentar();
      await f.preencher({ valorReal: segundo });
      await f.salvar();

      f.ajustes()[0].flush(SEM_DIFERENCA);
      await f.app.assentar();

      expect(textoDe(f.dialogo()!.querySelector('h2'))).toBe('Nada a ajustar');
    });
  }

  it('CA8: o resumo recarregado depois do envio sem resposta não desfaz o "ajustado"', async () => {
    const f = await abrirComLancamentos();
    // Um lançamento fechado durante o envio, cuja resposta chega com a folha do ajuste aberta.
    await f.lancar();
    await f.preencher({ valor: '10', categoriaId: '1' });
    await f.salvar();
    const [anterior] = f.escritas();
    await f.acionar(f.botaoDe('Cancelar'));
    await f.acionar(
      [...f.tela().querySelectorAll<HTMLElement>('app-resumo-do-mes button')].find(
        (botao) => textoDe(botao) === 'Ajustar saldo',
      )!,
    );
    const ajustes = () => f.app.http.match((pedido) => pedido.url === URL_DOS_AJUSTES);
    await f.preencher({ valorReal: '10' });
    await f.salvar();
    ajustes()[0].flush(null, { status: 500, statusText: 'Falha' });
    await f.app.assentar();

    anterior.flush({});
    await f.app.assentar();
    (await f.app.chamada(URL_DO_RESUMO)).flush({ ...RESUMO, saldo: 10 });
    await f.app.assentar();
    await f.salvar();
    ajustes()[0].flush(SEM_DIFERENCA);
    await f.app.assentar();

    expect(f.dialogo()).toBeNull();
    expect(f.anuncio()).toBe('Saldo ajustado');
  });

  it('um segundo "Salvar" durante o envio não envia de novo', async () => {
    const f = await abrirAjuste('Ajustar saldo');
    await f.preencher({ valorReal: '10' });

    await f.salvar();
    expect(textoDe(f.dialogo()!.querySelector('.principal'))).toBe('Salvando…');
    await f.salvar();

    expect(f.ajustes()).toHaveLength(1);
  });

  it('CA8: a falha depois de fechar a folha é avisada na tela', async () => {
    const f = await abrirAjuste('Ajustar saldo investido');
    await f.preencher({ valorReal: '10' });
    await f.salvar();
    const [envio] = f.ajustes();
    await f.acionar(f.botaoDe('Cancelar'));

    envio.flush(null, { status: 500, statusText: 'Falha' });
    await f.app.assentar();

    expect(corrido(f.alerta())).toContain(
      'Ajuste do saldo investido para R$ 10,00: não houve confirmação ao salvar.',
    );
  });

  it('o foco volta a quem abriu o ajuste', async () => {
    const f = await abrirComLancamentos();
    const botao = f.tela().querySelector<HTMLElement>('[aria-label="Ajustar saldo investido"]')!;
    await f.acionar(botao);

    await f.acionar(f.botaoDe('Cancelar'));

    expect(document.activeElement).toBe(botao);
  });
});
