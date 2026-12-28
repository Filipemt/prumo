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

const URL_1 = `${URL_DAS_SESSOES}/5/exercicios/1`;
const CONCLUSAO = `${URL_DAS_SESSOES}/5/conclusao`;

const comPrimeiro = (feito: boolean, carga: number | null) =>
  hoje({
    treinos: [
      treino({ exercicios: [exercicioDoTreino(1, { feito, carga }), exercicioDoTreino(2)] }),
    ],
  });

function visibilidade(estado: DocumentVisibilityState) {
  Object.defineProperty(document, 'visibilityState', { configurable: true, value: estado });
  document.dispatchEvent(new Event('visibilitychange'));
}

/** O celular aberto com 12 kg. */
function aberto() {
  const t = montarTreino();
  t.abrir(comPrimeiro(false, 12));
  return t;
}

describe('TreinoDoDia: a tela volta a ficar visível', () => {
  afterEach(() => Reflect.deleteProperty(document, 'visibilityState'));

  it('CA4: relê e mostra o que outro aparelho gravou', () => {
    const t = aberto();
    visibilidade('hidden');
    t.http.expectNone(URL_DE_HOJE);
    visibilidade('visible');
    t.reler(comPrimeiro(false, 35));

    expect(t.estado.exercicios()[0].carga).toBe('35');
    t.estado.marcar(1, true);
    expect(t.um('PUT', URL_1).request.body).toEqual({ feito: true, carga: 35 });
  });

  it('CA4: marcar antes de a releitura chegar não manda a carga velha', () => {
    const t = aberto();
    visibilidade('visible');
    t.estado.marcar(1, true);

    t.http.expectNone(URL_1);
    expect(t.estado.exercicios()[0].feito).toBe(true);
    t.reler(comPrimeiro(false, 35));
    expect(t.um('PUT', URL_1).request.body).toEqual({ feito: true, carga: 35 });
  });

  /** A releitura da volta não chega. */
  function voltarSemRede(t: ReturnType<typeof aberto>) {
    visibilidade('visible');
    t.um('GET', URL_DE_HOJE).flush(null, { status: 503, statusText: 'erro' });
    t.http.match(() => true);
  }

  it('CA4: se a releitura falhar, o que esperava por ela não vai com valor velho', () => {
    const t = aberto();
    visibilidade('visible');
    t.estado.marcar(1, true);
    t.um('GET', URL_DE_HOJE).flush(null, { status: 503, statusText: 'erro' });

    t.http.expectNone(URL_1);
    expect(t.estado.exercicios()[0]).toMatchObject({ feito: true, situacao: 'falhou' });
  });

  it('CA4: depois de uma releitura que falhou, a próxima marcação lê antes de enviar', () => {
    const t = aberto();
    voltarSemRede(t);
    t.estado.marcar(1, true);

    t.http.expectNone(URL_1);
    t.reler(comPrimeiro(false, 35));
    expect(t.um('PUT', URL_1).request.body).toEqual({ feito: true, carga: 35 });
  });

  it('CA4: concluir sem conseguir ler não envia nem conclui', () => {
    const t = aberto();
    t.estado.digitar(1, '40');
    voltarSemRede(t);
    t.estado.concluir();
    t.um('GET', URL_DE_HOJE).flush(null, { status: 503, statusText: 'erro' });

    t.http.expectNone(URL_1);
    t.http.expectNone(CONCLUSAO);
    expect(t.estado.falha()).toEqual({ acao: 'concluir', pendentes: true });
    expect(t.estado.exercicios()[0]).toMatchObject({ carga: '40', situacao: 'falhou' });
  });

  it('CA4: o que não foi salvo continua; o campo não mexido acompanha o servidor', () => {
    const t = aberto();
    t.estado.marcar(1, true);
    t.falhar('PUT', URL_1);
    visibilidade('visible');
    t.reler(comPrimeiro(false, 35));

    expect(t.estado.exercicios()[0]).toMatchObject({
      feito: true,
      carga: '35',
      situacao: 'falhou',
    });
  });

  it('CA4: a carga digitada e não salva vale sobre a do servidor', () => {
    const t = aberto();
    t.estado.digitar(1, '40');
    visibilidade('visible');
    t.reler(comPrimeiro(true, 35));

    expect(t.estado.exercicios()[0]).toMatchObject({ feito: true, carga: '40' });
  });

  it('CA4: "Tentar de novo" lê antes, para não devolver um valor velho', () => {
    const t = aberto();
    t.estado.marcar(1, true);
    t.falhar('PUT', URL_1);
    t.estado.tentarDeNovo();

    t.http.expectNone(URL_1);
    t.reler(comPrimeiro(false, 35));
    expect(t.um('PUT', URL_1).request.body).toEqual({ feito: true, carga: 35 });
  });

  it('CA4: concluir com pendência que falhou lê, envia e só então conclui', () => {
    const t = aberto();
    t.estado.marcar(1, true);
    t.falhar('PUT', URL_1);
    t.estado.concluir();

    t.http.expectNone(CONCLUSAO);
    t.reler(comPrimeiro(false, 35));
    const envio = t.um('PUT', URL_1);
    expect(envio.request.body).toEqual({ feito: true, carga: 35 });
    envio.flush(comPrimeiro(true, 35).treinos[0]);
    t.um('POST', CONCLUSAO);
  });

  it('sair da tela durante a releitura lê antes de enviar', () => {
    const t = aberto();
    const pai = TestBed.inject(EnvironmentInjector);
    const injetor = createEnvironmentInjector([TreinoDoDia], pai);
    const tela = injetor.get(TreinoDoDia);
    tela.carregar();
    t.reler(comPrimeiro(false, 12));
    visibilidade('visible');
    tela.marcar(1, true);
    injetor.destroy();

    t.http.expectNone(URL_1);
    const leituras = t.http.match(URL_DE_HOJE).filter((leitura) => !leitura.cancelled);
    leituras.at(-1)!.flush(comPrimeiro(false, 35));
    expect(t.um('PUT', URL_1).request.body).toEqual({ feito: true, carga: 35 });
  });
});

describe('TreinoDoDia: avisos que já não valem', () => {
  it('o aviso de pendências some quando tudo é salvo', () => {
    const t = aberto();
    t.estado.marcar(1, true);
    t.falhar('PUT', URL_1);
    t.estado.concluir();
    t.reler(comPrimeiro(false, 12));
    t.falhar('PUT', URL_1);
    expect(t.estado.falha()).toEqual({ acao: 'concluir', pendentes: true });

    t.estado.tentarDeNovo();
    t.reler(comPrimeiro(false, 12));
    t.responder('PUT', URL_1, comPrimeiro(true, 12).treinos[0]);
    expect(t.estado.falha()).toBeNull();
  });

  it.each([
    ['concluir', treino(), CONCLUIDO],
    ['iniciar', undefined, treino()],
    ['descartar', treino(), undefined],
  ] as const)(
    'resposta perdida ao %s: se a releitura mostra feito, não diz que falhou',
    (acao, antes, depois) => {
      const t = montarTreino();
      t.abrir(hoje({ treinos: antes ? [antes] : [] }));
      if (acao === 'iniciar') {
        t.estado.iniciar(1);
        t.falhar('POST', URL_DAS_SESSOES, 0);
      } else if (acao === 'concluir') {
        t.estado.concluir();
        t.falhar('POST', CONCLUSAO, 0);
      } else {
        t.estado.descartar();
        t.falhar('DELETE', `${URL_DAS_SESSOES}/5`, 0);
      }
      t.reler(hoje({ treinos: depois ? [depois] : [] }));

      expect(t.estado.falha()).toBeNull();
    },
  );
});
