import { montarTreino } from './testes/montar-treino';
import { CONCLUIDO, URL_DAS_SESSOES, URL_DE_HOJE, hoje, treino } from './testes/sessao';
import { SEMANA, URL_DAS_FICHAS, URL_DA_SEMANA } from './testes/treino';

const ultimaCarga = (exercicioId: number) => `/api/treino/exercicios/${exercicioId}/ultima-carga`;

describe('TreinoDoDia: leitura', () => {
  it('CA9: fica carregando até as duas leituras chegarem', () => {
    const t = montarTreino();
    t.estado.carregar();

    expect(t.estado.estado()).toBe('carregando');
    expect(t.estado.situacao()).toBeNull();
    t.responder('GET', URL_DE_HOJE, hoje({ ficha: null }));
    expect(t.estado.situacao()).toBeNull();
    t.responder('GET', URL_DAS_FICHAS, { fichas: [] });
    expect(t.estado.situacao()).toBeNull();
    t.responder('GET', URL_DA_SEMANA, SEMANA);
    expect(t.estado.situacao()).toBe('sem-fichas');
  });

  it('CA9: falha na leitura é erro, nunca vazio, e "Tentar de novo" lê outra vez', () => {
    const t = montarTreino();
    t.estado.carregar();
    t.um('GET', URL_DAS_FICHAS);
    t.um('GET', URL_DA_SEMANA);
    t.falhar('GET', URL_DE_HOJE);

    expect(t.estado.estado()).toBe('erro');
    expect(t.estado.situacao()).toBeNull();

    t.abrir();
    expect(t.estado.estado()).toBe('conteudo');
  });

  it('CA1: dia com ficha mostra os exercícios com a última carga', () => {
    const t = montarTreino();
    t.abrir();

    expect(t.estado.situacao()).toBe('antes');
    expect(t.estado.previa()?.nome).toBe('Treino A');
    expect(t.estado.previa()?.exercicios.map((e) => e.ultimaCarga)).toEqual([80, null, null]);
  });

  it('CA2: dia sem ficha é descanso', () => {
    const t = montarTreino();
    t.abrir(hoje({ ficha: null }));

    expect(t.estado.situacao()).toBe('descanso');
    expect(t.estado.previa()).toBeNull();
  });

  it('CA4: retoma o treino em andamento, com os feitos', () => {
    const t = montarTreino();
    const emCurso = treino();
    emCurso.exercicios[0].feito = true;
    t.abrir(hoje({ treinos: [emCurso, CONCLUIDO] }));

    expect(t.estado.situacao()).toBe('em-andamento');
    expect(t.estado.feitos()).toBe(1);
    expect(t.estado.treino()?.inicio).toBe('2026-12-28T02:00:00Z');
  });

  it('CA7: o treino concluído hoje aparece como concluído', () => {
    const t = montarTreino();
    t.abrir(hoje({ treinos: [CONCLUIDO] }));

    expect(t.estado.situacao()).toBe('concluido');
    expect(t.estado.treino()?.duracaoSegundos).toBe(1200);
  });
});

describe('TreinoDoDia: trocar ficha', () => {
  it('CA1: busca a última carga de cada exercício com peso da ficha escolhida', () => {
    const t = montarTreino();
    t.abrir(hoje({ ficha: null }));
    t.estado.escolher(1);

    expect(t.estado.escolhendo()).toBe('carregando');
    t.responder('GET', ultimaCarga(11), { carga: 80 });
    t.responder('GET', ultimaCarga(12), { carga: null });
    t.http.expectNone(ultimaCarga(13));

    expect(t.estado.escolhendo()).toBeNull();
    expect(t.estado.previa()?.exercicios.map((e) => e.ultimaCarga)).toEqual([80, null, null]);
  });

  it('CA9: falha ao buscar a última carga é erro, e dá para tentar de novo', () => {
    const t = montarTreino();
    t.abrir();
    t.estado.escolher(2);
    t.falhar('GET', ultimaCarga(14));

    expect(t.estado.escolhendo()).toBe('erro');

    t.estado.escolher(2);
    t.responder('GET', ultimaCarga(14), { carga: 40 });
    expect(t.estado.previa()?.nome).toBe('Treino B');
  });

  it('a escolha mais nova vale, mesmo que a anterior ainda não tenha respondido', () => {
    const t = montarTreino();
    t.abrir();
    t.estado.escolher(2);
    const antiga = t.um('GET', ultimaCarga(14));
    t.estado.escolher(1);

    expect(antiga.cancelled).toBe(true);
    expect(t.estado.previa()?.nome).toBe('Treino A');
  });

  it('CA1: enquanto a ficha nova não chega, e se falhar, a anterior continua', () => {
    const t = montarTreino();
    t.abrir();
    t.estado.escolher(2);

    expect(t.estado.previa()?.nome).toBe('Treino A');
    t.falhar('GET', ultimaCarga(14));
    expect(t.estado.previa()?.nome).toBe('Treino A');
  });
});

describe('TreinoDoDia: iniciar, concluir e descartar', () => {
  it('CA3: inicia a ficha e passa a em andamento, sem enviar duas vezes', () => {
    const t = montarTreino();
    t.abrir();
    t.estado.iniciar(1);
    t.estado.iniciar(1);
    const pedido = t.um('POST', URL_DAS_SESSOES);

    expect(pedido.request.body).toEqual({ fichaId: 1 });
    expect(t.estado.enviando()).toBe('iniciar');
    pedido.flush(treino());
    expect(t.estado.enviando()).toBeNull();
    expect(t.estado.situacao()).toBe('em-andamento');
  });

  it('CA4: com treino já em andamento em outro aparelho, avisa e relê', () => {
    const t = montarTreino();
    t.abrir();
    t.estado.iniciar(1);
    t.falhar('POST', URL_DAS_SESSOES, 409, { detail: 'Já há um treino em andamento.' });

    expect(t.estado.falha()).toEqual({ acao: 'iniciar', detalhe: 'Já há um treino em andamento.' });
    t.reler(hoje({ treinos: [treino()] }));
    expect(t.estado.situacao()).toBe('em-andamento');
  });

  it('CA5: conclui e passa a concluído, com a duração', () => {
    const t = montarTreino();
    t.abrir(hoje({ treinos: [treino()] }));
    t.estado.concluir();
    t.responder('POST', `${URL_DAS_SESSOES}/5/conclusao`, CONCLUIDO);

    expect(t.estado.situacao()).toBe('concluido');
    expect(t.estado.treino()?.duracaoSegundos).toBe(1200);
  });

  it('CA8: depois de concluir, inicia outro e passa a em andamento', () => {
    const t = montarTreino();
    t.abrir(hoje({ treinos: [CONCLUIDO] }));
    t.estado.iniciar(2);
    t.responder('POST', URL_DAS_SESSOES, treino({ id: 6, fichaId: 2 }));

    expect(t.estado.situacao()).toBe('em-andamento');
    expect(t.estado.treino()?.id).toBe(6);
  });

  it('CA9: falha ao concluir mantém o treino e diz qual ação falhou', () => {
    const t = montarTreino();
    t.abrir(hoje({ treinos: [treino()] }));
    t.estado.concluir();
    t.falhar('POST', `${URL_DAS_SESSOES}/5/conclusao`, 0);

    expect(t.estado.falha()).toEqual({ acao: 'concluir' });
    expect(t.estado.enviando()).toBeNull();
    expect(t.estado.situacao()).toBe('em-andamento');
  });

  it('CA6: descartar volta ao estado anterior ao início', () => {
    const t = montarTreino();
    t.abrir(hoje({ treinos: [treino()] }));
    t.estado.descartar();
    t.um('DELETE', `${URL_DAS_SESSOES}/5`).flush(null, { status: 204, statusText: 'No Content' });

    expect(t.estado.situacao()).toBe('antes');
    expect(t.estado.enviando()).toBeNull();
  });

  it('CA6: se o descarte falhar, o treino continua', () => {
    const t = montarTreino();
    t.abrir(hoje({ treinos: [treino()] }));
    t.estado.descartar();
    t.falhar('DELETE', `${URL_DAS_SESSOES}/5`);

    expect(t.estado.falha()).toEqual({ acao: 'descartar' });
    expect(t.estado.situacao()).toBe('em-andamento');
  });

  it('CA6: treino que já não existe conta como descartado', () => {
    const t = montarTreino();
    t.abrir(hoje({ treinos: [treino()] }));
    t.estado.descartar();
    t.falhar('DELETE', `${URL_DAS_SESSOES}/5`, 404);

    expect(t.estado.falha()).toBeNull();
    expect(t.estado.situacao()).toBe('antes');
  });
});
