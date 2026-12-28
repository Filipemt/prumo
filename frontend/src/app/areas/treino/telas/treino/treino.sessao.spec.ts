import { exercicioDoTreino, treino } from '../../dados/testes/sessao';
import { CONCLUIDO, URL_DAS_SESSOES, abrirTreinoDoDia, hoje } from '../../testes/treino-do-dia';

const URL_1 = `${URL_DAS_SESSOES}/5/exercicios/1`;

async function emAndamento() {
  const t = await abrirTreinoDoDia();
  await t.carregar(hoje({ treinos: [treino()] }));
  return t;
}

const comPrimeiro = (feito: boolean, carga: number | null) =>
  treino({ exercicios: [exercicioDoTreino(1, { feito, carga }), exercicioDoTreino(2)] });

describe('Treino: a sessão', () => {
  it('CA3: mostra início, tempo decorrido e feitos', async () => {
    const t = await emAndamento();

    // Começou às 23h00 em São Paulo; o relógio dos testes marca 23h30.
    expect(t.texto()).toContain('Iniciado às 23:00');
    expect(t.texto()).toContain('00:30:00');
    expect(t.texto()).toContain('0 de 2 feitos');
  });

  it('CA3: marcar e registrar a carga grava na API', async () => {
    const t = await emAndamento();
    await t.preencher(t.carga(0), '82,5');
    const pedido = await t.app.chamada(URL_1);

    expect(pedido.request.body).toEqual({ feito: false, carga: 82.5 });
    pedido.flush(comPrimeiro(false, 82.5));
    await t.app.assentar();
    await t.acionar(t.marca(0));
    expect((await t.app.chamada(URL_1)).request.body).toEqual({ feito: true, carga: 82.5 });
    expect(t.texto()).toContain('1 de 2 feitos');
  });

  it('CA9: falha ao salvar mantém marcação e carga na tela e reenvia', async () => {
    const t = await emAndamento();
    await t.preencher(t.carga(0), '82,5');
    await t.falhar(URL_1);
    await t.acionar(t.marca(0));
    await t.carregar(hoje({ treinos: [treino()] }));
    await t.falhar(URL_1);

    expect(t.texto()).toContain('Não foi possível salvar');
    expect(t.texto()).toContain('A marcação e a carga continuam na tela.');
    expect(t.marca(0).checked).toBe(true);
    expect(t.carga(0).value).toBe('82,5');

    await t.acionar(t.botao('Tentar de novo'));
    await t.carregar(hoje({ treinos: [treino()] }));
    await t.responder(URL_1, comPrimeiro(true, 82.5));
    expect(t.texto()).not.toContain('Não foi possível salvar');
  });

  it('carga inválida mostra a mensagem junto do campo', async () => {
    const t = await emAndamento();
    await t.preencher(t.carga(0), '10000');

    expect(t.carga(0).getAttribute('aria-invalid')).toBe('true');
    expect(t.linhas()[0].textContent).toContain('Use um número de 0 a 9999,99.');
    t.app.http.expectNone(URL_1);
  });

  it('CA5: concluir mostra duração, feitos e as cargas comparadas', async () => {
    const t = await emAndamento();
    await t.acionar(t.botao('Concluir treino'));
    await t.responder(`${URL_DAS_SESSOES}/5/conclusao`, {
      ...CONCLUIDO,
      exercicios: [exercicioDoTreino(1, { feito: true, carga: 82.5 }), exercicioDoTreino(2)],
    });

    expect(t.texto()).toContain('Treino concluído');
    expect(t.texto()).toContain('23:00 – 23:20');
    expect(t.texto()).toContain('20 min');
    expect(t.texto()).toContain('1 de 2');
    expect(t.texto()).toContain('82,5 kg · +2,5 kg');
    expect(t.texto()).toContain('Não feito');
    expect(document.activeElement).toBe(t.um('h1'));
  });

  it('CA6: descartar pede confirmação; "Voltar" não apaga', async () => {
    const t = await emAndamento();
    await t.acionar(t.botao('Descartar treino'));

    expect(t.folha()!.textContent).toContain('O treino iniciado às 23:00 é apagado');
    await t.acionar(t.botao('Voltar'));
    expect(t.folha()).toBeNull();
    t.app.http.expectNone(`${URL_DAS_SESSOES}/5`);
  });

  it('CA6: confirmado, volta ao antes de iniciar; a folha fica até a resposta', async () => {
    const t = await emAndamento();
    await t.acionar(t.botao('Descartar treino'));
    await t.acionar(t.botao('Descartar'));
    const pedido = await t.app.chamada(`${URL_DAS_SESSOES}/5`);

    await t.acionar(t.botao('Voltar'));
    await t.teclar(t.folha()!, 'Escape');
    expect(t.folha()).not.toBeNull();

    pedido.flush(null, { status: 204, statusText: 'No Content' });
    await t.app.assentar();
    expect(t.folha()).toBeNull();
    expect(t.botao('Iniciar treino')).toBeDefined();
  });

  it('CA6: falha ao descartar aparece na folha e o treino continua', async () => {
    const t = await emAndamento();
    await t.acionar(t.botao('Descartar treino'));
    await t.acionar(t.botao('Descartar'));
    await t.falhar(`${URL_DAS_SESSOES}/5`);

    expect(t.folha()!.textContent).toContain('Não foi possível descartar o treino');
    expect(t.texto()).toContain('Tempo decorrido');
  });

  it('CA7: corrigir o concluído e "Pronto" atualiza o resumo', async () => {
    const t = await abrirTreinoDoDia();
    await t.carregar(hoje({ treinos: [CONCLUIDO] }));
    await t.acionar(t.botao('Corrigir'));
    expect(t.botao('Fichas')).toBeUndefined();

    await t.acionar(t.marca(0));
    await t.responder(URL_1, { ...comPrimeiro(true, null), fim: CONCLUIDO.fim });
    await t.preencher(t.carga(0), '75');
    await t.responder(URL_1, { ...comPrimeiro(true, 75), fim: CONCLUIDO.fim });
    await t.acionar(t.botao('Pronto'));

    expect(t.linhas()).toHaveLength(0);
    expect(t.texto()).toContain('75 kg · −5 kg');
    expect(t.texto()).toContain('1 de 2');
  });

  it('CA8: "Treinar de novo" escolhe a ficha e inicia outro', async () => {
    const t = await abrirTreinoDoDia();
    await t.carregar(hoje({ treinos: [CONCLUIDO] }));
    await t.acionar(t.botao('Treinar de novo'));
    expect(t.folha()!.textContent).toContain('O plano da semana não muda.');

    await t.acionar(t.botao('Iniciar Treino A'));
    const pedido = await t.app.chamada(URL_DAS_SESSOES);
    await t.acionar(t.botao('Cancelar'));
    expect(t.folha()).not.toBeNull();

    pedido.flush(treino({ id: 6 }));
    await t.app.assentar();
    expect(t.folha()).toBeNull();
    expect(t.texto()).toContain('Tempo decorrido');
  });

  it('CA5: enquanto conclui, nada se edita e não dá para descartar', async () => {
    const t = await emAndamento();
    await t.acionar(t.botao('Concluir treino'));
    await t.app.chamada(`${URL_DAS_SESSOES}/5/conclusao`);

    expect(t.marca(0).disabled).toBe(true);
    expect(t.carga(0).readOnly).toBe(true);
    expect(t.botao('Descartar treino').getAttribute('aria-disabled')).toBe('true');
    await t.acionar(t.botao('Descartar treino'));
    expect(t.folha()).toBeNull();
  });

  it('CA9: falha ao trocar de ficha avisa na folha, e a anterior continua', async () => {
    const t = await abrirTreinoDoDia();
    await t.carregar();
    await t.acionar(t.botao('Trocar ficha'));
    await t.acionar(t.folha()!.querySelectorAll<HTMLElement>('app-opcao-de-ficha button')[1]);
    await t.acionar(t.botao('Usar Treino B'));
    await t.falhar('/api/treino/exercicios/14/ultima-carga');

    expect(t.folha()!.textContent).toContain('Não foi possível trocar a ficha');
    expect(t.titulo()).toBe('Treino A');
  });

  it('CA1: cancelar a troca abandona a busca', async () => {
    const t = await abrirTreinoDoDia();
    await t.carregar();
    await t.acionar(t.botao('Trocar ficha'));
    await t.acionar(t.folha()!.querySelectorAll<HTMLElement>('app-opcao-de-ficha button')[1]);
    await t.acionar(t.botao('Usar Treino B'));
    const busca = await t.app.chamada('/api/treino/exercicios/14/ultima-carga');
    await t.acionar(t.botao('Cancelar'));

    expect(t.folha()).toBeNull();
    expect(busca.cancelled).toBe(true);
    expect(t.titulo()).toBe('Treino A');
  });

  it('"Cancelar" aparece sem ação enquanto o novo treino é iniciado', async () => {
    const t = await abrirTreinoDoDia();
    await t.carregar(hoje({ treinos: [CONCLUIDO] }));
    await t.acionar(t.botao('Treinar de novo'));
    await t.acionar(t.botao('Iniciar Treino A'));

    expect(t.botao('Cancelar').getAttribute('aria-disabled')).toBe('true');
  });
});
