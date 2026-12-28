import { TrocaDeMes } from '@componentes/troca-de-mes/troca-de-mes';
import { abrirFinancas } from '../../testes/financas';
import { MES_PASSADO, RESUMO } from '../../dados/testes/resumo';

describe('Finanças: troca de mês', () => {
  afterEach(() => sessionStorage.clear());

  it('antes da primeira resposta não há para onde navegar', async () => {
    const { indisponivel } = await abrirFinancas();

    expect(indisponivel('Mês anterior')).toBe(true);
    expect(indisponivel('Próximo mês')).toBe(true);
  });

  it('CA2: no mês atual só volta; o mês escolhido vai para o endereço', async () => {
    const { app, responder, indisponivel, mudarDeMes, titulo, anuncio } = await abrirFinancas();
    await responder(RESUMO);
    expect(indisponivel('Próximo mês')).toBe(true);
    expect(indisponivel('Mês anterior')).toBe(false);

    await mudarDeMes('Mês anterior', '2026-11');

    expect(app.router.url).toBe('/financas?mes=2026-11');
    expect(titulo()).toBe('Novembro 2026');
    expect(anuncio()).toBe('Carregando Novembro 2026');

    await responder(MES_PASSADO);

    expect(anuncio()).toBe('Novembro 2026 carregado');
    expect(indisponivel('Próximo mês')).toBe(false);
  });

  it('CA2: volta até o mês do primeiro lançamento', async () => {
    const { app, responder, indisponivel, botao } = await abrirFinancas('/financas?mes=2026-10');
    await responder({ ...MES_PASSADO, mes: '2026-10' });

    expect(indisponivel('Mês anterior')).toBe(true);
    botao('Mês anterior').click();
    await app.assentar();

    expect(app.router.url).toBe('/financas?mes=2026-10');
    app.http.verify();
  });

  it('CA2: avança até o mês atual, que sai do endereço, e não passa dele', async () => {
    const { app, responder, indisponivel, mudarDeMes, botao } =
      await abrirFinancas('/financas?mes=2026-11');
    await responder(MES_PASSADO);

    await mudarDeMes('Próximo mês');
    await responder(RESUMO);
    botao('Próximo mês').click();
    await app.assentar();

    expect(app.router.url).toBe('/financas');
    expect(indisponivel('Próximo mês')).toBe(true);
    app.http.verify();
  });

  // A "Troca de mês" só é redesenhada depois: até lá, o botão no limite ainda emite.
  it('CA2: antes da resposta, o botão ainda não redesenhado não passa do primeiro mês', async () => {
    const { app, responder, mudarDeMes } = await abrirFinancas('/financas?mes=2026-11');
    await responder(MES_PASSADO);
    await mudarDeMes('Mês anterior', '2026-10');

    app.componente(TrocaDeMes).anterior.emit();
    await app.assentar();

    expect(app.router.url).toBe('/financas?mes=2026-10');
    app.http.verify();
  });

  it('CA2: antes da resposta, o botão ainda não redesenhado não passa do mês atual', async () => {
    const { app, responder, mudarDeMes } = await abrirFinancas('/financas?mes=2026-11');
    await responder(MES_PASSADO);
    await mudarDeMes('Próximo mês');

    app.componente(TrocaDeMes).proximo.emit();
    await app.assentar();

    expect(app.router.url).toBe('/financas');
    app.http.verify();
  });

  it('CA2: a troca atravessa a virada de ano', async () => {
    const { responder, mudarDeMes, titulo } = await abrirFinancas();
    await responder({ ...RESUMO, mes: '2027-01', mesAtual: '2027-01' });

    await mudarDeMes('Mês anterior', '2026-12');

    expect(titulo()).toBe('Dezembro 2026');
  });

  it('sem nenhum lançamento, só existe o mês atual', async () => {
    const { responder, indisponivel } = await abrirFinancas();

    await responder({ ...RESUMO, primeiroMes: null });

    expect(indisponivel('Mês anterior')).toBe(true);
    expect(indisponivel('Próximo mês')).toBe(true);
  });

  it('a resposta de um mês anterior não aparece no lugar do mês escolhido', async () => {
    const { responder, mudarDeMes, texto, titulo } = await abrirFinancas();
    await responder(RESUMO);
    const novembro = await mudarDeMes('Mês anterior', '2026-11');

    const outubro = await mudarDeMes('Mês anterior', '2026-10');

    expect(novembro.cancelled).toBe(true);
    expect(outubro.cancelled).toBe(false);
    expect(titulo()).toBe('Outubro 2026');
    expect(texto()).not.toContain('R$');
  });

  it('voltar do navegador leva ao mês de antes', async () => {
    const { app, responder, mudarDeMes, titulo } = await abrirFinancas();
    await responder(RESUMO);
    await mudarDeMes('Mês anterior', '2026-11');
    await responder(MES_PASSADO);

    app.abrir('/financas');
    await app.assentar();

    expect(titulo()).toBe('Dezembro 2026');
    expect(app.http.match(() => true)).toHaveLength(1);
  });
});
