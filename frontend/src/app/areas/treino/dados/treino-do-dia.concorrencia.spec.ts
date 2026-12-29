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
import { FICHAS } from './testes/treino';
import { TreinoDoDia } from './treino-do-dia';

const URL_1 = `${URL_DAS_SESSOES}/5/exercicios/1`;
const comPrimeiro = (feito: boolean, carga: number | null) =>
  treino({ exercicios: [exercicioDoTreino(1, { feito, carga }), exercicioDoTreino(2)] });

/** Outra tela de Treino sobre o mesmo aplicativo, como ao sair e voltar. */
const outraTela = () => TestBed.runInInjectionContext(() => new TreinoDoDia());

function emAndamento() {
  const t = montarTreino();
  t.abrir(hoje({ treinos: [treino()] }));
  return t;
}

/** A correção de um concluído, reaberta por causa de uma carga que não salvou. */
function reabertaPorFalha() {
  const t = montarTreino();
  t.abrir(hoje({ treinos: [CONCLUIDO] }));
  t.estado.corrigir();
  t.estado.digitar(1, '75');
  t.estado.confirmar(1);
  t.falhar('PUT', URL_1);
  const tela = outraTela();
  tela.carregar();
  t.reler(hoje({ treinos: [CONCLUIDO] }));
  return { ...t, tela };
}

describe('TreinoDoDia: a correção reaberta por uma falha', () => {
  it('CA7: não fecha enquanto se digita, se marca ou se salva', () => {
    const t = reabertaPorFalha();
    expect(t.tela.corrigindo()).toBe(true);

    t.tela.digitar(1, '750');
    expect(t.tela.corrigindo()).toBe(true);
    t.tela.marcar(1, true);
    expect(t.tela.corrigindo()).toBe(true);
    t.reler(hoje({ treinos: [CONCLUIDO] }));
    t.responder('PUT', URL_1, { ...comPrimeiro(true, 750), fim: CONCLUIDO.fim });
    expect(t.tela.corrigindo()).toBe(true);
  });

  it('CA7: não fecha sozinha quando "Tentar de novo" dá certo', () => {
    const t = reabertaPorFalha();
    t.tela.tentarDeNovo();
    expect(t.tela.corrigindo()).toBe(true);
    t.reler(hoje({ treinos: [CONCLUIDO] }));
    t.responder('PUT', URL_1, { ...comPrimeiro(false, 75), fim: CONCLUIDO.fim });

    expect(t.tela.corrigindo()).toBe(true);
  });

  it('CA9: uma carga inválida mantém a correção aberta ao voltar', () => {
    const t = montarTreino();
    t.abrir(hoje({ treinos: [CONCLUIDO] }));
    t.estado.corrigir();
    t.estado.digitar(1, 'abc');
    t.estado.confirmar(1);
    const tela = outraTela();
    tela.carregar();
    t.reler(hoje({ treinos: [CONCLUIDO] }));

    expect(tela.corrigindo()).toBe(true);
  });
});

describe('TreinoDoDia: o que não foi salvo', () => {
  it('CA9: redigitar o mesmo valor não apaga o aviso de falha', () => {
    const t = emAndamento();
    t.estado.digitar(1, '75');
    t.estado.confirmar(1);
    t.falhar('PUT', URL_1);
    t.estado.digitar(1, '750');
    t.estado.digitar(1, '75');

    expect(t.estado.exercicios()[0]).toMatchObject({ carga: '75', situacao: 'falhou' });
  });

  it('CA9: a falha de um envio não se perde se o usuário já estava digitando outro valor', () => {
    const t = emAndamento();
    t.estado.marcar(1, true);
    const envio = t.um('PUT', URL_1);
    t.estado.digitar(1, '8');
    envio.flush(null, { status: 500, statusText: 'Falha' });

    expect(t.estado.exercicios()[0]).toMatchObject({ carga: '8', situacao: 'falhou' });
  });

  it('voltar a digitar cancela o reenvio que esperava o envio anterior', () => {
    const t = emAndamento();
    t.estado.marcar(1, true);
    const envio = t.um('PUT', URL_1);
    t.estado.digitar(1, '8');
    t.estado.confirmar(1);
    t.estado.digitar(1, '82');
    envio.flush(comPrimeiro(true, null));

    t.http.expectNone(URL_1);
  });

  it('409 numa marcação relê a tela e diz o motivo', () => {
    const t = emAndamento();
    t.estado.marcar(1, true);
    const detalhe = 'Só o treino de hoje pode ser corrigido.';
    t.falhar('PUT', URL_1, 409, { detail: detalhe });

    t.reler();
    expect(t.estado.situacao()).toBe('antes');
    expect(t.estado.falha()).toEqual({ acao: 'marcar', detalhe });
  });
});

describe('TreinoDoDia: leituras e gravações ao mesmo tempo', () => {
  it.each([
    ['uma ação', (e: TreinoDoDia) => e.concluir(), 'POST', `${URL_DAS_SESSOES}/5/conclusao`],
    ['uma marcação', (e: TreinoDoDia) => e.marcar(1, true), 'PUT', URL_1],
  ])('%s gravada durante uma leitura pede a leitura de novo', (_, agir, metodo, url) => {
    const t = emAndamento();
    agir(t.estado);
    t.estado.carregar();
    const antiga = t.um('GET', URL_DE_HOJE);
    t.responder(metodo, url, CONCLUIDO);

    expect(antiga.cancelled).toBe(true);
    t.um('GET', URL_DE_HOJE);
  });

  it('uma ação que termina depois de sair da tela faz a tela nova reler', () => {
    const t = montarTreino();
    t.abrir();
    const injetor = createEnvironmentInjector([TreinoDoDia], TestBed.inject(EnvironmentInjector));
    const antiga = injetor.get(TreinoDoDia);
    antiga.carregar();
    t.reler();
    antiga.iniciar(1);
    const pedido = t.um('POST', URL_DAS_SESSOES);
    injetor.destroy();
    t.estado.carregar();
    t.reler();
    pedido.flush(treino());

    t.reler(hoje({ treinos: [treino()] }));
    expect(t.estado.situacao()).toBe('em-andamento');
  });
});

describe('TreinoDoDia: a ficha trocada', () => {
  it('some se ela não existe mais na releitura', () => {
    const t = montarTreino();
    t.abrir();
    t.estado.escolher(2);
    t.responder('GET', '/api/treino/exercicios/14/ultima-carga', { carga: 40 });
    t.estado.carregar();
    t.reler(hoje(), [FICHAS[0]]);

    expect(t.estado.previa()?.nome).toBe('Treino A');
  });
});
