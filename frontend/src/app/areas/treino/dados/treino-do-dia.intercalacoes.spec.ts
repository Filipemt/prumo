import { EnvironmentInjector, createEnvironmentInjector } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { montarTreino } from './testes/montar-treino';
import {
  CONCLUIDO,
  URL_DAS_SESSOES,
  URL_DE_HOJE,
  exercicioDoTreino,
  hoje,
  treino,
} from './testes/sessao';
import { TreinoDoDia } from './treino-do-dia';

/** Releitura, envio, digitação e saída da tela em ordens diferentes. */
const URL_1 = `${URL_DAS_SESSOES}/5/exercicios/1`;
const CONCLUSAO = `${URL_DAS_SESSOES}/5/conclusao`;

const comPrimeiro = (feito: boolean, carga: number) =>
  treino({ exercicios: [exercicioDoTreino(1, { feito, carga }), exercicioDoTreino(2)] });
const dia = (feito: boolean, carga: number) => hoje({ treinos: [comPrimeiro(feito, carga)] });

function voltar() {
  Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' });
  document.dispatchEvent(new Event('visibilitychange'));
}

/** O celular aberto com 12 kg. */
function aberto() {
  const t = montarTreino();
  t.abrir(dia(false, 12));
  const primeiro = () => t.estado.exercicios()[0];
  function semRede() {
    t.um('GET', URL_DE_HOJE).flush(null, { status: 503, statusText: 'erro' });
    t.http.match(() => true);
  }
  return { ...t, primeiro, semRede };
}

/** Uma tela que dá para fechar no meio do teste. */
function outraTela(t: ReturnType<typeof aberto>) {
  const injetor = createEnvironmentInjector([TreinoDoDia], TestBed.inject(EnvironmentInjector));
  const tela = injetor.get(TreinoDoDia);
  tela.carregar();
  t.reler(dia(false, 12));
  return { tela, sair: () => injetor.destroy() };
}

describe('TreinoDoDia: releitura durante um envio', () => {
  afterEach(() => Reflect.deleteProperty(document, 'visibilityState'));

  it('o envio que dá certo não deixa a linha presa e o treino conclui', () => {
    const t = aberto();
    t.estado.marcar(1, true);
    const envio = t.um('PUT', URL_1);
    voltar();
    t.reler(dia(false, 35));
    envio.flush(comPrimeiro(true, 12));

    expect(t.primeiro().situacao).toBeNull();
    expect(t.primeiro().carga).toBe('12');
    t.estado.concluir();
    t.um('POST', CONCLUSAO).flush(CONCLUIDO);
    expect(t.estado.enviando()).toBeNull();
  });

  it('o feito que outro aparelho marcou durante o envio não conta como mudança daqui', () => {
    const t = aberto();
    t.estado.digitar(1, '40');
    t.estado.confirmar(1);
    const envio = t.um('PUT', URL_1);
    voltar();
    t.reler(dia(true, 12));
    envio.flush(comPrimeiro(false, 40));

    t.estado.concluir();
    t.http.expectNone(URL_1);
    t.um('POST', CONCLUSAO);
  });

  it('o envio que falha fica como não salvo, e concluir lê, envia e conclui', () => {
    const t = aberto();
    t.estado.marcar(1, true);
    const envio = t.um('PUT', URL_1);
    voltar();
    t.reler(dia(false, 35));
    envio.flush(null, { status: 500, statusText: 'erro' });

    expect(t.primeiro()).toMatchObject({ feito: true, carga: '35', situacao: 'falhou' });
    t.estado.concluir();
    t.reler(dia(false, 35));
    const reenvio = t.um('PUT', URL_1);
    expect(reenvio.request.body).toEqual({ feito: true, carga: 35 });
    reenvio.flush(comPrimeiro(true, 35));
    t.um('POST', CONCLUSAO);
  });

  it('o que se digitou depois do envio continua, e o resto fica como foi gravado', () => {
    const t = aberto();
    t.estado.marcar(1, true);
    const envio = t.um('PUT', URL_1);
    voltar();
    t.reler(dia(false, 35));
    t.estado.digitar(1, '40');
    envio.flush(comPrimeiro(true, 12));

    expect(t.primeiro()).toMatchObject({ feito: true, carga: '40', situacao: null });
    t.estado.confirmar(1);
    expect(t.um('PUT', URL_1).request.body).toEqual({ feito: true, carga: 40 });
  });

  it('o envio que esperava o anterior não sai se ele falhar: lê antes', () => {
    const t = aberto();
    t.estado.marcar(1, true);
    const envio = t.um('PUT', URL_1);
    t.estado.marcar(1, false);
    voltar();
    envio.flush(null, { status: 500, statusText: 'erro' });

    t.http.expectNone(URL_1);
    expect(t.primeiro().situacao).toBe('falhou');
    t.reler(dia(false, 35));
    t.estado.tentarDeNovo();
    t.reler(dia(false, 35));
    expect(t.um('PUT', URL_1).request.body).toEqual({ feito: false, carga: 35 });
  });

  it('releitura que falha com um envio em curso não apaga a segunda marcação', () => {
    const t = aberto();
    t.estado.marcar(1, true);
    const envio = t.um('PUT', URL_1);
    voltar();
    t.estado.marcar(1, false);
    t.semRede();
    envio.flush(comPrimeiro(true, 12));

    expect(t.primeiro()).toMatchObject({ feito: false, situacao: 'falhou' });
  });
});

describe('TreinoDoDia: reenvio na fila com quem espera o envio terminar', () => {
  it('concluir espera o reenvio e só então conclui', () => {
    const t = aberto();
    t.estado.marcar(1, true);
    const envio = t.um('PUT', URL_1);
    t.estado.marcar(1, false);
    t.estado.concluir();
    envio.flush(comPrimeiro(true, 12));

    t.http.expectNone(CONCLUSAO);
    expect(t.estado.enviando()).toBe('concluir');
    t.um('PUT', URL_1).flush(comPrimeiro(false, 12));
    t.um('POST', CONCLUSAO);
    expect(t.estado.falha()).toBeNull();
  });

  it('a correção espera o reenvio e volta ao resumo sem avisar falha', () => {
    const t = montarTreino();
    t.abrir(hoje({ treinos: [CONCLUIDO] }));
    t.estado.corrigir();
    t.estado.marcar(1, false);
    const envio = t.um('PUT', URL_1);
    t.estado.marcar(1, true);
    t.estado.terminarCorrecao();
    envio.flush(CONCLUIDO);

    expect(t.estado.falha()).toBeNull();
    expect(t.estado.corrigindo()).toBe(true);
    t.um('PUT', URL_1).flush(CONCLUIDO);
    expect(t.estado.corrigindo()).toBe(false);
    expect(t.estado.falha()).toBeNull();
  });
});

describe('TreinoDoDia: digitação enquanto a releitura não chega', () => {
  afterEach(() => Reflect.deleteProperty(document, 'visibilityState'));

  it('não envia o número pela metade: espera o usuário sair do campo', () => {
    const t = aberto();
    voltar();
    t.estado.marcar(1, true);
    t.estado.digitar(1, '4');
    t.reler(dia(false, 12));

    t.http.expectNone(URL_1);
    t.estado.digitar(1, '45');
    t.estado.confirmar(1);
    expect(t.um('PUT', URL_1).request.body).toEqual({ feito: true, carga: 45 });
  });

  it('se o campo voltar ao que estava, envia a marcação', () => {
    const t = aberto();
    voltar();
    t.estado.marcar(1, true);
    t.estado.digitar(1, '1');
    t.estado.digitar(1, '12');
    t.reler(dia(false, 12));

    expect(t.um('PUT', URL_1).request.body).toEqual({ feito: true, carga: 12 });
  });
});

describe('TreinoDoDia: sair durante a releitura', () => {
  afterEach(() => Reflect.deleteProperty(document, 'visibilityState'));

  it('a conclusão pedida continua: lê, envia o que só foi digitado e conclui', () => {
    const t = aberto();
    const { tela, sair } = outraTela(t);
    tela.digitar(1, '40');
    voltar();
    t.http.match(() => true);
    tela.carregar();
    tela.concluir();
    sair();
    t.http.match((pedido) => !pedido.url.endsWith('/hoje'));
    const leituras = t.http.match(URL_DE_HOJE).filter((leitura) => !leitura.cancelled);
    leituras.at(-1)!.flush(dia(false, 12));

    const envio = t.um('PUT', URL_1);
    expect(envio.request.body).toEqual({ feito: false, carga: 40 });
    envio.flush(comPrimeiro(false, 40));
    t.um('POST', CONCLUSAO);
  });

  it('sem conseguir ler, a marcação fica como não salva', () => {
    const t = aberto();
    const { tela, sair } = outraTela(t);
    voltar();
    t.http.match(() => true);
    tela.carregar();
    tela.marcar(1, true);
    sair();
    t.http
      .match(URL_DE_HOJE)
      .filter((leitura) => !leitura.cancelled)
      .at(-1)!
      .flush(null, { status: 503, statusText: 'erro' });
    t.http.match((pedido) => pedido.method === 'GET');

    t.http.expectNone(URL_1);
    expect(t.primeiro()).toMatchObject({ feito: true, situacao: 'falhou' });
  });
});
