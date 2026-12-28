import { AcaoDeAdicionar } from '@estrutura/acao-de-adicionar';
import { TestBed } from '@angular/core/testing';
import {
  AULA,
  URL_DE_ESCRITA,
  comEdicao,
  comNovo,
  erroDe,
  folha,
  marcar,
  preencher,
  tituloDaFolha,
  valorDe,
} from '../../testes/evento';
import {
  DA_SEMANA,
  abrirAgenda,
  abrirComEventos,
  eventosNaTela,
  responderEventos,
  responderSituacao,
  tocar,
} from '../../testes/tela';

describe('Agenda: formulário de evento', () => {
  afterEach(() => sessionStorage.clear());

  it('CA2: o novo abre com o dia e o próximo horário, e todos os campos', async () => {
    const app = await comNovo();

    expect(tituloDaFolha(app)).toBe('Novo evento');
    const campos = ['titulo', 'dataInicial', 'horaInicial', 'dataFinal', 'horaFinal'];
    expect(campos.map((nome) => valorDe(app, nome))).toEqual([
      '',
      '2026-12-20',
      '11:00',
      '2026-12-20',
      '12:00',
    ]);
    for (const nome of ['diaInteiro', 'repeticao', 'cor', 'local', 'descricao']) {
      expect(app.elemento(`app-folha-inferior [name="${nome}"]`), nome).not.toBeNull();
    }
  });

  it('CA2: cria com o que foi informado e atualiza a visão', async () => {
    const app = await comNovo();
    await preencher(app, 'titulo', 'Jantar');
    await preencher(app, 'dataInicial', '2026-12-22');
    await preencher(app, 'horaFinal', '13:30');
    await preencher(app, 'repeticao', 'MENSAL');
    await tocar(app, 'Cor: Padrão');
    await marcar(app, 'app-opcao-de-cor input[value="11"]');
    await preencher(app, 'local', 'Casa');
    await preencher(app, 'descricao', 'Linha um\nLinha dois');

    await tocar(app, 'Salvar');

    const pedido = await app.chamada(URL_DE_ESCRITA);
    expect(pedido.request.method).toBe('POST');
    expect(pedido.request.body).toEqual({
      titulo: 'Jantar',
      diaInteiro: false,
      inicio: '2026-12-22T11:00',
      fim: '2026-12-22T13:30',
      cor: '11',
      local: 'Casa',
      descricao: 'Linha um\nLinha dois',
      repeticao: 'MENSAL',
    });
    pedido.flush(
      { ...AULA, id: 'jantar', titulo: 'Jantar' },
      { status: 201, statusText: 'Created' },
    );
    await app.assentar();
    await responderEventos(app, DA_SEMANA, [{ ...AULA, id: 'jantar', titulo: 'Jantar' }]);

    expect(folha(app)).toBeNull();
    expect(app.elemento('[role="status"]')?.textContent).toBe('Evento salvo');
    expect(eventosNaTela(app)).toEqual(['Jantar']);
  });

  it('CA2: no dia inteiro os horários somem e só as datas vão', async () => {
    const app = await comNovo();
    await preencher(app, 'titulo', 'Feriado');
    await marcar(app, 'input[name="diaInteiro"]');
    await preencher(app, 'dataFinal', '2026-12-22');

    expect(app.elemento('[name="horaInicial"]')).toBeNull();
    expect(app.elemento('[name="horaFinal"]')).toBeNull();
    await tocar(app, 'Salvar');

    expect((await app.chamada(URL_DE_ESCRITA)).request.body).toMatchObject({
      diaInteiro: true,
      inicio: '2026-12-20',
      fim: '2026-12-22',
    });
  });

  it('CA2: a edição parte dos dados do evento e envia a repetição nula', async () => {
    const app = await comEdicao();

    expect(tituloDaFolha(app)).toBe('Editar evento');
    expect(valorDe(app, 'titulo')).toBe('Aula de inglês');
    expect(valorDe(app, 'horaInicial')).toBe('19:00');
    expect(app.elemento('[name="cor"]')?.textContent).toContain('Lavanda');
    await preencher(app, 'titulo', 'Aula de francês');
    await tocar(app, 'Salvar');

    const pedido = await app.chamada(`${URL_DE_ESCRITA}/aula`);
    expect(pedido.request.method).toBe('PUT');
    expect(pedido.request.body).toEqual({
      titulo: 'Aula de francês',
      diaInteiro: false,
      inicio: '2026-12-20T19:00',
      fim: '2026-12-20T20:00',
      cor: '1',
      local: 'Escola Centro',
      descricao: 'Levar o livro.',
      repeticao: null,
    });
  });

  it('CA2: "Personalizada" só é opção em quem já a tem', async () => {
    const opcoes = (app: Awaited<ReturnType<typeof comNovo>>) =>
      [...app.tela.querySelectorAll('select[name="repeticao"] option')].map((no) =>
        no.textContent?.trim(),
      );

    expect(opcoes(await comNovo())).toEqual([
      'Não repete',
      'Todo dia',
      'Toda semana',
      'Todo mês',
      'Todo ano',
    ]);
    sessionStorage.clear();
    const app = await comEdicao({ ...AULA, repetido: true, repeticao: 'PERSONALIZADA' });
    expect(opcoes(app)).toContain('Personalizada');
    expect(valorDe(app, 'repeticao')).toBe('PERSONALIZADA');
  });

  it('CA6: campo inválido mostra o erro junto dele, sem enviar e sem perder o digitado', async () => {
    const app = await comNovo();
    await preencher(app, 'local', 'Casa');
    await preencher(app, 'horaFinal', '08:00');

    await tocar(app, 'Salvar');

    expect(erroDe(app, 'titulo')).toBe('Informe o título.');
    expect(erroDe(app, 'horaFinal')).toBe('O fim não pode ser antes do início.');
    expect(document.activeElement).toBe(app.elemento('[name="titulo"]'));
    expect(valorDe(app, 'local')).toBe('Casa');
    app.http.expectNone((pedido) => pedido.method === 'POST');

    await preencher(app, 'horaInicial', '07:00');
    expect(erroDe(app, 'horaFinal')).toBeUndefined();
  });

  it('CA2: apagada no meio da digitação, a data inicial ainda leva a final junto', async () => {
    const app = await comNovo();
    await preencher(app, 'dataFinal', '2026-12-21');

    // O `input type=date` informa "" enquanto o dia digitado é só "0".
    await preencher(app, 'dataInicial', '');
    await preencher(app, 'dataInicial', '');
    await preencher(app, 'dataInicial', '2026-12-05');

    expect(valorDe(app, 'dataFinal')).toBe('2026-12-06');
  });

  it('CA2: a data final escolhida com a inicial vazia fica como está', async () => {
    const app = await comNovo();
    await preencher(app, 'dataInicial', '');
    await preencher(app, 'dataFinal', '2026-12-28');

    await preencher(app, 'dataInicial', '2026-12-05');

    expect(valorDe(app, 'dataFinal')).toBe('2026-12-28');
  });

  for (const [rotulo, dados, url] of [
    ['avulso', AULA, `${URL_DE_ESCRITA}/aula`],
    ['repetido', { ...AULA, repetido: true }, `${URL_DE_ESCRITA}/aula?alcance=SOMENTE_ESTE`],
  ] as const) {
    it(`CA6: o 404 ao salvar o ${rotulo} mantém o formulário e o digitado`, async () => {
      const app = await comEdicao(dados);
      await preencher(app, 'titulo', 'Conversação');
      await tocar(app, 'Salvar');
      if (dados.repetido) {
        await tocar(app, 'Salvar');
      }

      (await app.chamada(url)).flush(
        { codigo: 'EVENTO_NAO_ENCONTRADO', detail: 'O evento não existe mais.' },
        { status: 404, statusText: 'Not Found' },
      );
      await app.assentar();

      expect(app.elemento('app-alerta')?.textContent).toContain('O evento não existe mais.');
      expect(tituloDaFolha(app)).toBe('Editar evento');
      expect(valorDe(app, 'titulo')).toBe('Conversação');
      // Repetir não adianta: o "Salvar" fica parado, e sair atualiza a visão.
      await tocar(app, 'Salvar');
      app.http.expectNone((pedido) => pedido.method === 'PUT');
      await tocar(app, 'Cancelar');
      await responderEventos(app, DA_SEMANA, []);
      expect(folha(app)).toBeNull();
    });
  }

  it('CA6: a recusa da API vai para os campos, com o digitado mantido', async () => {
    const app = await comNovo();
    await preencher(app, 'titulo', 'Jantar');
    await tocar(app, 'Salvar');

    (await app.chamada(URL_DE_ESCRITA)).flush(
      { erros: { inicio: 'Valor inválido.', local: 'Use no máximo 1024 caracteres.' } },
      { status: 400, statusText: 'Bad Request' },
    );
    await app.assentar();

    expect(erroDe(app, 'dataInicial')).toBe('Valor inválido.');
    expect(erroDe(app, 'local')).toBe('Use no máximo 1024 caracteres.');
    expect(valorDe(app, 'titulo')).toBe('Jantar');
  });

  for (const [status, aviso] of [
    [503, 'Não houve confirmação ao salvar.'],
    [0, 'Não houve confirmação ao salvar.'],
    [403, 'Não foi possível salvar.'],
  ] as const) {
    it(`CA6: falha ${status} ao salvar mostra o erro e mantém o digitado`, async () => {
      const app = await comNovo();
      await preencher(app, 'titulo', 'Jantar');
      await preencher(app, 'descricao', 'Levar a sobremesa');
      await tocar(app, 'Salvar');

      (await app.chamada(URL_DE_ESCRITA)).flush(null, { status, statusText: 'Falha' });
      await app.assentar();

      expect(app.elemento('app-folha-inferior app-alerta')?.textContent).toContain(aviso);
      expect(valorDe(app, 'titulo')).toBe('Jantar');
      expect(valorDe(app, 'descricao')).toBe('Levar a sobremesa');
      expect(app.elemento<HTMLFieldSetElement>('fieldset')!.disabled).toBe(false);
    });
  }

  it('CA6: com a agenda desconectada ao salvar, oferece conectar e mantém o digitado', async () => {
    const app = await comNovo();
    await preencher(app, 'titulo', 'Jantar');
    await tocar(app, 'Salvar');

    (await app.chamada(URL_DE_ESCRITA)).flush(
      { codigo: 'AGENDA_RECONECTAR', detail: 'O acesso à agenda expirou.' },
      { status: 409, statusText: 'Conflict' },
    );
    await app.assentar();

    expect(app.elemento('app-alerta')?.textContent).toContain('O acesso à agenda expirou.');
    expect(app.elemento('app-folha-inferior a')?.getAttribute('href')).toBe(
      '/api/conta/agenda/conectar',
    );
    expect(valorDe(app, 'titulo')).toBe('Jantar');
  });

  it('durante o envio, um segundo "Salvar" não repete nem a folha fecha', async () => {
    const app = await comNovo();
    await preencher(app, 'titulo', 'Jantar');
    await tocar(app, 'Salvar');
    await app.chamada(URL_DE_ESCRITA);

    await tocar(app, 'Salvando…');
    await tocar(app, 'Cancelar');
    await tocar(app, 'Fechar');

    app.http.expectNone(URL_DE_ESCRITA);
    expect(folha(app)).not.toBeNull();
  });

  it('no celular, o "+" da barra abre o novo evento', async () => {
    const app = await abrirComEventos({ computador: false });
    expect(app.tela.textContent).not.toContain('Novo evento');

    app.elemento('button[aria-label="Adicionar"]')!.click();
    await app.assentar();

    expect(tituloDaFolha(app)).toBe('Novo evento');
  });

  it('sem a agenda conectada, não há como criar evento', async () => {
    const app = await abrirAgenda();
    await responderSituacao(app, 'DESCONECTADA');

    expect(TestBed.inject(AcaoDeAdicionar).acao()).toBeNull();
    expect(app.texto).not.toContain('Novo evento');
  });
});
