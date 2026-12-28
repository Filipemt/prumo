import { TestBed } from '@angular/core/testing';
import { LancamentosApi } from '@areas/financas/dados/lancamentos-api';
import type { Resumo } from '@areas/financas/dados/resumo';
import { Aplicacao } from '@testes/montar';
import { URL_DA_SITUACAO } from '@areas/agenda/dados/testes/eventos';
import { RESUMO, SEM_GASTO_HOJE, URL_DO_RESUMO, gasto } from '@areas/financas/dados/testes/resumo';
import { TAREFAS, URL_DAS_TAREFAS } from '@areas/tarefas/dados/testes/tarefas';
import { textoDe } from '@testes/texto';

const NAO_AUTORIZADO = { status: 401, statusText: 'Unauthorized' };
const INDISPONIVEL = { status: 500, statusText: 'Internal Server Error' };
/** Nada disto pode aparecer antes de uma resposta com sucesso. */
const VALOR_OU_VAZIO = /R\$|0,00|nenhum|nada por aqui/i;

async function abrirHoje() {
  const app = new Aplicacao();
  app.abrir('/');
  await app.comSessao();
  const painel = () => app.elemento('section.dinheiro')!;
  const pedido = await app.chamada(URL_DO_RESUMO);
  // Tarefas e agenda não são deste painel: respondidas, só sobram as chamadas dele.
  (await app.chamada(URL_DAS_TAREFAS)).flush(TAREFAS);
  (await app.chamada(URL_DA_SITUACAO)).flush({ situacao: 'DESCONECTADA' });
  // O treino não é deste caso: sai da fila, sem resposta, e o painel dele fica carregando.
  app.http.match((pedido) => pedido.url.startsWith('/api/treino/'));
  const responder = async (resumo: Resumo) => {
    pedido.flush(resumo);
    await app.assentar();
  };
  const falhar = async () => {
    pedido.flush(null, INDISPONIVEL);
    await app.assentar();
  };
  const linhas = () =>
    [...painel().querySelectorAll('li')].map((linha) => textoDe(linha).replace(/\s/g, ' '));
  const texto = () => textoDe(painel()).replace(/\s+/g, ' ');
  const repetir = () => painel().querySelector<HTMLButtonElement>('app-erro-compacto button')!;
  /** O que o formulário do lançamento faz depois de gravar. */
  const gravarLancamento = async () => {
    TestBed.inject(LancamentosApi).atualizar();
    await app.assentar();
  };
  return { app, painel, pedido, responder, falhar, linhas, texto, repetir, gravarLancamento };
}

describe('Hoje: painel Dinheiro', () => {
  afterEach(() => sessionStorage.clear());

  it('pede o resumo sem informar o mês', async () => {
    const { pedido } = await abrirHoje();

    expect(pedido.request.method).toBe('GET');
    expect(pedido.request.urlWithParams).toBe(URL_DO_RESUMO);
  });

  it('CA1: mostra o saldo, o gasto de hoje e os gastos, como vieram da API', async () => {
    const { painel, responder, linhas, texto } = await abrirHoje();

    await responder(RESUMO);

    expect(textoDe(painel().querySelector('app-valor-em-dinheiro'))).toBe('R$ 4.280 ,50');
    expect(texto()).toContain('Saldo');
    expect(texto()).toMatch(/Gasto hoje R\$ 38,90/);
    expect(linhas()).toEqual(['Transporte − 20,00', 'Padaria − 18,90']);
    expect(textoDe(painel().querySelector('app-cabecalho-do-painel'))).toBe('Dinheiro dezembro');
  });

  it('CA1: não calcula o total: mostra o `gasto` recebido mesmo que os itens somem outro', async () => {
    const { responder, texto } = await abrirHoje();

    await responder({ ...RESUMO, hoje: { ...RESUMO.hoje, gasto: 500 } });

    expect(texto()).toContain('R$ 500,00');
    expect(texto()).not.toContain('38,90');
  });

  it('CA2: sem gasto no dia, vejo o saldo e "Nenhum gasto hoje"', async () => {
    const { painel, responder, linhas, texto } = await abrirHoje();

    await responder(SEM_GASTO_HOJE);

    expect(textoDe(painel().querySelector('app-valor-em-dinheiro'))).toBe('R$ 4.280 ,50');
    expect(textoDe(painel().querySelector('app-vazio-compacto'))).toBe('Nenhum gasto hoje');
    expect(linhas()).toEqual([]);
    expect(texto()).not.toMatch(/0,00|Gasto hoje R\$/);
    expect(painel().querySelector('app-estado-vazio')).toBeNull();
  });

  it('CA3: o valor de um gasto leva "−" e a cor de gasto', async () => {
    const { painel, responder } = await abrirHoje();

    await responder(RESUMO);

    const valores = [...painel().querySelectorAll('li .valor')];
    expect(valores).toHaveLength(2);
    for (const valor of valores) {
      expect(valor.textContent?.trim().startsWith('−')).toBe(true);
      expect(valor.classList).toContain('gasto');
    }
  });

  it('CA4: gasto sem descrição aparece com o nome da categoria', async () => {
    const { responder, linhas } = await abrirHoje();

    await responder({
      ...RESUMO,
      hoje: { gasto: 9, quantidade: 1, gastos: [gasto(7, 9, '', 'Restaurante')] },
    });

    expect(linhas()).toEqual(['Restaurante − 9,00']);
  });

  it('a última linha de gastos não tem divisória; as outras têm', async () => {
    const { painel, responder } = await abrirHoje();

    await responder(RESUMO);

    const divisorias = [...painel().querySelectorAll('li')].map((linha) =>
      linha.classList.contains('divisoria'),
    );
    expect(divisorias).toEqual([true, false]);
  });

  it('com `hoje` nulo, mostra o saldo e o link, sem gasto do dia nem vazio', async () => {
    const { painel, responder, linhas, texto } = await abrirHoje();

    await responder({ ...RESUMO, hoje: null });

    expect(textoDe(painel().querySelector('app-valor-em-dinheiro'))).toBe('R$ 4.280 ,50');
    expect(painel().querySelector('a[appLink]')).not.toBeNull();
    expect(texto()).not.toMatch(/Gasto hoje|nenhum/i);
    expect(linhas()).toEqual([]);
  });

  it('a descrição é texto, nunca HTML', async () => {
    const { painel, responder, texto } = await abrirHoje();
    const descricao = '<img src=x onerror=alert(1)>';

    await responder({
      ...RESUMO,
      hoje: { gasto: 9, quantidade: 1, gastos: [gasto(7, 9, descricao)] },
    });

    expect(texto()).toContain(descricao);
    expect(painel().querySelector('img')).toBeNull();
  });

  it('saldo negativo leva o "−" antes do R$', async () => {
    const { painel, responder } = await abrirHoje();

    await responder({ ...RESUMO, saldo: -1234.05 });

    const saldo = painel().querySelector('app-valor-em-dinheiro');
    expect(textoDe(saldo)).toBe('− R$ 1.234 ,05');
  });

  it('com mais gastos do que a API manda, avisa quantos estão à mostra', async () => {
    const { responder, texto } = await abrirHoje();

    await responder({ ...RESUMO, hoje: { ...RESUMO.hoje, quantidade: 130 } });

    expect(texto()).toContain('Mostrando 2 de 130 gastos de hoje');
  });

  it('com todos os gastos à mostra, não há aviso', async () => {
    const { responder, texto } = await abrirHoje();

    await responder(RESUMO);

    expect(texto()).not.toContain('Mostrando');
  });

  it('CA5 carregando: esqueleto e anúncio, sem valor, "nenhum" nem link', async () => {
    const { painel, texto } = await abrirHoje();

    expect(painel().querySelectorAll('app-esqueleto')).toHaveLength(5);
    expect(textoDe(painel().querySelector('[role=status]'))).toBe('Carregando Dinheiro');
    expect(texto()).not.toMatch(VALOR_OU_VAZIO);
    expect(painel().querySelector('a, button, [role=alert]')).toBeNull();
  });

  it('CA5 erro: "Tentar de novo", sem valor, "nenhum" nem mês', async () => {
    const { painel, falhar, texto, repetir } = await abrirHoje();

    await falhar();

    expect(textoDe(painel().querySelector('[role=alert]'))).toBe(
      'Dinheiro: Não foi possível carregar. Tentar de novo',
    );
    expect(textoDe(repetir())).toBe('Tentar de novo');
    expect(texto()).not.toMatch(VALOR_OU_VAZIO);
    expect(texto()).not.toContain('dezembro');
    expect(painel().querySelector('app-esqueleto, a')).toBeNull();
  });

  it('"Tentar de novo" repete só o resumo, uma vez, mesmo com dois cliques', async () => {
    const { app, falhar, repetir, texto } = await abrirHoje();
    await falhar();
    const botao = repetir();

    botao.click();
    botao.click();
    await app.assentar();

    const pedidos = app.http.match(() => true);
    expect(pedidos.map((p) => p.request.url)).toEqual([URL_DO_RESUMO]);
    expect(texto()).toContain('Carregando Dinheiro');

    pedidos[0].flush(RESUMO);
    await app.assentar();

    expect(texto()).toContain('R$ 38,90');
  });

  it('CA6: "Ver finanças" leva a Finanças', async () => {
    const { app, painel, responder } = await abrirHoje();
    await responder(RESUMO);

    painel().querySelector<HTMLAnchorElement>('a[appLink]')!.click();
    (await app.chamada('/api/auth/me')).flush({ nome: 'x', email: 'x@example.com' });
    await app.assentar();

    expect(textoDe(app.elemento('h1'))).toBe('Finanças');
    expect(app.router.url).toBe('/financas');
  });

  it('com 401 volto a Entrar, e depois do login volto a Hoje', async () => {
    const { app, pedido } = await abrirHoje();

    pedido.flush(null, NAO_AUTORIZADO);
    await app.assentar();

    expect(app.router.url).toBe('/entrar');
    expect(sessionStorage.getItem('prumo.rota-pedida')).toBeNull();
  });

  it('ao sair de Hoje, a consulta em curso é cancelada', async () => {
    const { app, pedido } = await abrirHoje();

    app.abrir('/treino');
    (await app.chamada('/api/auth/me')).flush({ nome: 'x', email: 'x@example.com' });
    await app.assentar();

    expect(pedido.cancelled).toBe(true);
  });

  it('não guarda valor nem descrição no navegador', async () => {
    const { responder } = await abrirHoje();

    await responder(RESUMO);

    const guardado = JSON.stringify([localStorage, sessionStorage]);
    expect(guardado).not.toMatch(/Padaria|4280|38\.9/);
  });

  it('CA5: salvo um lançamento, o painel busca o resumo e mostra o novo saldo', async () => {
    const { app, painel, responder, texto, gravarLancamento } = await abrirHoje();
    await responder(RESUMO);

    await gravarLancamento();
    const novo = await app.chamada(URL_DO_RESUMO);

    // Até a resposta chegar, o que estava na tela continua.
    expect(texto()).toContain('R$ 38,90');
    expect(painel().querySelector('app-esqueleto')).toBeNull();

    novo.flush({ ...RESUMO, saldo: 100 });
    await app.assentar();

    expect(textoDe(painel().querySelector('app-valor-em-dinheiro'))).toBe('R$ 100 ,00');
  });

  it('CA5: se a releitura depois de salvar falhar, o valor antigo sai e vejo o erro', async () => {
    const { app, painel, responder, texto, repetir, gravarLancamento } = await abrirHoje();
    await responder(RESUMO);

    await gravarLancamento();
    (await app.chamada(URL_DO_RESUMO)).flush(null, INDISPONIVEL);
    await app.assentar();

    expect(painel().querySelector('[role=alert]')).not.toBeNull();
    expect(texto()).not.toMatch(VALOR_OU_VAZIO);

    repetir().click();
    await app.assentar();
    (await app.chamada(URL_DO_RESUMO)).flush(RESUMO);
    await app.assentar();

    expect(texto()).toContain('R$ 38,90');
  });

  it('CA5: salvo com a primeira consulta em curso, só a resposta da nova vale', async () => {
    const { app, pedido, texto, gravarLancamento } = await abrirHoje();

    await gravarLancamento();
    const novo = await app.chamada(URL_DO_RESUMO);

    expect(pedido.cancelled).toBe(true);
    novo.flush(RESUMO);
    await app.assentar();
    expect(texto()).toContain('R$ 38,90');
  });
});
