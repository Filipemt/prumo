import { TestBed } from '@angular/core/testing';
import { montarTreino } from './testes/montar-treino';
import { CONCLUIDO, URL_DAS_SESSOES, exercicioDoTreino, hoje, treino } from './testes/sessao';
import { TreinoDoDia } from './treino-do-dia';

const URL_1 = `${URL_DAS_SESSOES}/5/exercicios/1`;
const URL_2 = `${URL_DAS_SESSOES}/5/exercicios/2`;
const CONCLUSAO = `${URL_DAS_SESSOES}/5/conclusao`;

function emAndamento() {
  const t = montarTreino();
  t.abrir(hoje({ treinos: [treino()] }));
  const linha = (posicao = 1) => t.estado.exercicios()[posicao - 1];
  return { ...t, linha };
}

const comPrimeiro = (feito: boolean, carga: number | null) =>
  treino({ exercicios: [exercicioDoTreino(1, { feito, carga }), exercicioDoTreino(2)] });

describe('TreinoDoDia: marcação e carga', () => {
  it('CA3: marcar grava na hora, com os dois campos', () => {
    const t = emAndamento();
    t.estado.marcar(1, true);
    const pedido = t.um('PUT', URL_1);

    expect(pedido.request.body).toEqual({ feito: true, carga: null });
    expect(t.linha()).toMatchObject({ feito: true, situacao: 'salvando' });
    pedido.flush(comPrimeiro(true, null));
    expect(t.linha()).toMatchObject({ feito: true, situacao: null });
    expect(t.estado.feitos()).toBe(1);
  });

  it('CA3: a carga é enviada ao confirmar, não a cada tecla', () => {
    const t = emAndamento();
    t.estado.digitar(1, '8');
    t.estado.digitar(1, '82,5');
    t.http.expectNone(URL_1);
    t.estado.confirmar(1);

    expect(t.um('PUT', URL_1).request.body).toEqual({ feito: false, carga: 82.5 });
  });

  it('confirmar sem ter mudado nada não envia', () => {
    const t = emAndamento();
    t.estado.confirmar(1);

    t.http.expectNone(URL_1);
  });

  it('CA9: falha ao salvar mantém a marcação e a carga, e tentar de novo reenvia', () => {
    const t = emAndamento();
    t.estado.digitar(1, '82,5');
    t.estado.marcar(1, true);
    t.falhar('PUT', URL_1);

    expect(t.linha()).toMatchObject({ feito: true, carga: '82,5', situacao: 'falhou' });

    t.estado.confirmar(1);
    t.reler(hoje({ treinos: [treino()] }));
    const pedido = t.um('PUT', URL_1);
    expect(pedido.request.body).toEqual({ feito: true, carga: 82.5 });
    pedido.flush(comPrimeiro(true, 82.5));
    expect(t.linha()).toMatchObject({ carga: '82,5', situacao: null });
  });

  it('CA9: a carga digitada e não salva continua depois de sair e voltar à tela', () => {
    const t = emAndamento();
    t.estado.digitar(1, '90');
    t.estado.confirmar(1);
    t.falhar('PUT', URL_1);
    const outra = TestBed.runInInjectionContext(() => new TreinoDoDia());

    outra.carregar();
    t.reler(hoje({ treinos: [treino()] }), []);

    expect(outra.exercicios()[0]).toMatchObject({ carga: '90', situacao: 'falhou' });
  });

  it('CA4: treino descartado em outro aparelho faz a tela reler', () => {
    const t = emAndamento();
    t.estado.marcar(1, true);
    t.falhar('PUT', URL_1, 404, { detail: 'Treino não encontrado.' });

    t.reler();
    expect(t.estado.situacao()).toBe('antes');
  });

  it('carga inválida não é enviada e continua no campo, com a mensagem', () => {
    const t = emAndamento();
    t.estado.digitar(1, '82,555');
    t.estado.confirmar(1);

    t.http.expectNone(URL_1);
    expect(t.linha()).toMatchObject({ carga: '82,555', situacao: 'invalida' });
    expect(t.linha().erro).toBeTruthy();
  });

  it('um envio por vez no mesmo exercício; o último valor é o que vale', () => {
    const t = emAndamento();
    t.estado.marcar(1, true);
    const primeiro = t.um('PUT', URL_1);
    t.estado.digitar(1, '85');
    t.estado.confirmar(1);
    t.http.expectNone(URL_1);

    primeiro.flush(comPrimeiro(true, null));
    expect(t.linha()).toMatchObject({ feito: true, carga: '85' });
    expect(t.um('PUT', URL_1).request.body).toEqual({ feito: true, carga: 85 });
  });

  it('o que está sendo digitado não é enviado quando o envio anterior responde', () => {
    const t = emAndamento();
    t.estado.marcar(1, true);
    const primeiro = t.um('PUT', URL_1);
    t.estado.digitar(1, '8');
    primeiro.flush(comPrimeiro(true, null));

    t.http.expectNone(URL_1);
    expect(t.linha()).toMatchObject({ feito: true, carga: '8' });
  });

  it('a resposta de um exercício não desfaz o que outro já gravou', () => {
    const t = emAndamento();
    t.estado.marcar(1, true);
    t.estado.marcar(2, true);
    const primeiro = t.um('PUT', URL_1);
    t.um('PUT', URL_2).flush(
      treino({
        exercicios: [exercicioDoTreino(1, { feito: true }), exercicioDoTreino(2, { feito: true })],
      }),
    );
    // Lida no servidor antes de o segundo ser gravado, chega depois.
    primeiro.flush(comPrimeiro(true, null));

    expect(t.estado.feitos()).toBe(2);
  });

  it('CA7: corrigir o treino concluído atualiza o resumo', () => {
    const t = montarTreino();
    t.abrir(hoje({ treinos: [CONCLUIDO] }));
    t.estado.digitar(1, '85');
    t.estado.marcar(1, true);
    t.responder('PUT', URL_1, { ...CONCLUIDO, ...comPrimeiro(true, 85), fim: CONCLUIDO.fim });

    expect(t.estado.situacao()).toBe('concluido');
    expect(t.estado.feitos()).toBe(1);
    expect(t.estado.exercicios()[0].carga).toBe('85');
  });

  it('CA7: "Pronto" só volta ao resumo depois de salvar', () => {
    const t = montarTreino();
    t.abrir(hoje({ treinos: [CONCLUIDO] }));
    expect(t.estado.corrigindo()).toBe(false);
    t.estado.corrigir();
    t.estado.marcar(1, true);
    t.falhar('PUT', URL_1);
    t.estado.terminarCorrecao();
    t.reler(hoje({ treinos: [CONCLUIDO] }));
    t.falhar('PUT', URL_1);

    expect(t.estado.corrigindo()).toBe(true);
    expect(t.estado.falha()).toEqual({ acao: 'corrigir', pendentes: true });

    t.estado.terminarCorrecao();
    t.reler(hoje({ treinos: [CONCLUIDO] }));
    t.responder('PUT', URL_1, { ...comPrimeiro(true, null), fim: CONCLUIDO.fim });
    expect(t.estado.corrigindo()).toBe(false);
  });

  it('CA9: "Tentar de novo" reenvia só o que falhou', () => {
    const t = emAndamento();
    t.estado.marcar(2, true);
    t.falhar('PUT', URL_2);
    t.estado.tentarDeNovo();
    t.reler(hoje({ treinos: [treino()] }));

    t.http.expectNone(URL_1);
    t.um('PUT', URL_2);
  });

  it('CA5: concluir envia antes o que falta e só então conclui', () => {
    const t = emAndamento();
    t.estado.digitar(1, '85');
    t.estado.concluir();

    t.http.expectNone(CONCLUSAO);
    expect(t.estado.enviando()).toBe('concluir');
    t.responder('PUT', URL_1, comPrimeiro(false, 85));
    t.um('POST', CONCLUSAO);
  });

  it('CA9: com marcação que não salva, não conclui e avisa', () => {
    const t = emAndamento();
    t.estado.marcar(1, true);
    t.falhar('PUT', URL_1);
    t.estado.concluir();
    t.reler(hoje({ treinos: [treino()] }));
    t.falhar('PUT', URL_1);

    t.http.expectNone(CONCLUSAO);
    expect(t.estado.falha()).toEqual({ acao: 'concluir', pendentes: true });
    expect(t.estado.enviando()).toBeNull();
    expect(t.linha().feito).toBe(true);
  });

  it('CA6: descartar esquece o que não foi salvo', () => {
    const t = emAndamento();
    t.estado.marcar(1, true);
    t.falhar('PUT', URL_1);
    t.estado.descartar();
    t.um('DELETE', `${URL_DAS_SESSOES}/5`).flush(null, { status: 204, statusText: 'No Content' });
    t.abrir(hoje({ treinos: [treino()] }));

    expect(t.linha()).toMatchObject({ feito: false, situacao: null });
  });
});
