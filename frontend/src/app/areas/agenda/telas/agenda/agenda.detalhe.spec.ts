import { URL_DOS_EVENTOS, evento } from '../../dados/testes/eventos';
import {
  AULA,
  SERIE,
  URL_DE_ESCRITA,
  abrirEvento,
  alcances,
  comDetalhe,
  folha,
  marcar,
  tituloDaFolha,
} from '../../testes/evento';
import {
  DA_SEMANA,
  abrirComEventos,
  eventosNaTela,
  responderEventos,
  tocar,
} from '../../testes/tela';

const linhas = (app: Awaited<ReturnType<typeof comDetalhe>>) =>
  [...app.tela.querySelectorAll('app-folha-inferior li')].map((no) =>
    [...no.children].map((filho) => filho.textContent?.trim()).join(': '),
  );

describe('Agenda: detalhe e exclusão', () => {
  afterEach(() => sessionStorage.clear());

  it('CA1: ao tocar no evento, mostra data, horário, repetição, local, descrição e Meet', async () => {
    const app = await comDetalhe(SERIE);

    expect(tituloDaFolha(app)).toBe('Aula de inglês');
    expect(app.elemento('#folha-texto')?.textContent).toBe(
      'Domingo, 20 de dezembro · 19:00 – 20:00',
    );
    expect(linhas(app)).toEqual(['Repetição: Toda semana', 'Local: Escola Centro']);
    expect(folha(app)?.textContent).toContain('Levar o livro.');
    const meet = app.elemento<HTMLAnchorElement>('app-folha-inferior a')!;
    expect(meet.href).toBe('https://meet.example.com/aula');
    expect(meet.rel).toContain('noopener');
  });

  it('CA1: sem local, descrição e Meet, eles não aparecem', async () => {
    const app = await comDetalhe(
      evento({ id: 'a', titulo: 'Aula de inglês', linkMeet: 'javascript:alert(1)' }),
    );

    expect(linhas(app)).toEqual(['Repetição: Não repete']);
    expect(app.elemento('app-folha-inferior .descricao')).toBeNull();
    expect(app.elemento('app-folha-inferior a')).toBeNull();
  });

  it('CA1: a descrição em HTML aparece como texto, sem marcação desenhada', async () => {
    const app = await comDetalhe({
      ...AULA,
      descricao: '<p>Levar <b>o livro</b></p><img src="x" onerror="alert(1)">',
    });

    const descricao = app.elemento('app-folha-inferior .descricao')!;
    expect(descricao.querySelector('p')!.textContent).toBe('Levar o livro');
    expect(descricao.querySelector('img, b')).toBeNull();
  });

  it('CA1: abre pelo teclado, com Enter e com a barra de espaço', async () => {
    for (const key of ['Enter', ' ']) {
      const app = await abrirComEventos({}, [AULA]);
      const alvo = app.elemento('app-evento')!;
      expect(alvo.getAttribute('role')).toBe('button');
      expect(alvo.tabIndex).toBe(0);

      alvo.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
      await app.assentar();

      expect(tituloDaFolha(app)).toBe('Aula de inglês');
      sessionStorage.clear();
    }
  });

  it('CA5: no evento de outra pessoa não há "Editar" nem "Excluir"', async () => {
    const app = await comDetalhe({ ...AULA, somenteLeitura: true });

    const botoes = [...app.tela.querySelectorAll('app-folha-inferior button')].map((no) =>
      (no.getAttribute('aria-label') ?? no.textContent)?.trim(),
    );
    expect(botoes).toEqual(['Fechar']);
    expect(folha(app)?.textContent).toContain('Só quem organizou o evento');
  });

  it('CA4: excluir pede confirmação, e "Voltar" não exclui', async () => {
    const app = await comDetalhe();

    await tocar(app, 'Excluir');

    expect(tituloDaFolha(app)).toBe('Excluir evento?');
    expect(app.elemento('#folha-texto')?.textContent).toContain('Não dá para desfazer.');
    app.http.expectNone((pedido) => pedido.method === 'DELETE');
    await tocar(app, 'Voltar');
    expect(tituloDaFolha(app)).toBe('Aula de inglês');
    app.http.expectNone((pedido) => pedido.method === 'DELETE');
  });

  it('CA4: o Esc na confirmação volta ao detalhe, sem excluir', async () => {
    const app = await comDetalhe();
    await tocar(app, 'Excluir');

    app
      .elemento('app-folha-inferior')!
      .dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await app.assentar();

    expect(tituloDaFolha(app)).toBe('Aula de inglês');
    app.http.expectNone((pedido) => pedido.method === 'DELETE');
  });

  it('CA6: sem confirmação da exclusão, passar a "Editar" consulta a visão de novo', async () => {
    const app = await comDetalhe();
    await tocar(app, 'Excluir');
    await tocar(app, 'Excluir');
    (await app.chamada(`${URL_DE_ESCRITA}/aula`)).flush(null, { status: 503, statusText: 'Falha' });
    await app.assentar();
    await tocar(app, 'Voltar');

    await tocar(app, 'Editar');
    await responderEventos(app, DA_SEMANA, []);

    expect(eventosNaTela(app)).toEqual([]);
    expect(tituloDaFolha(app)).toBe('Editar evento');
  });

  it('CA4: confirmada, exclui, fecha, anuncia e atualiza a visão', async () => {
    const app = await comDetalhe();
    await tocar(app, 'Excluir');

    await tocar(app, 'Excluir');
    const pedido = await app.chamada(`${URL_DE_ESCRITA}/aula`);
    expect(pedido.request.method).toBe('DELETE');
    pedido.flush(null, { status: 204, statusText: 'No Content' });
    await app.assentar();
    await responderEventos(app, DA_SEMANA, []);

    expect(folha(app)).toBeNull();
    expect(app.elemento('[role="status"]')?.textContent).toBe('Evento excluído');
    expect(eventosNaTela(app)).toEqual([]);
    expect(document.activeElement).toBe(app.elemento('h1'));
  });

  for (const [rotulo, alcance] of [
    ['Somente este', 'SOMENTE_ESTE'],
    ['Este e os seguintes', 'ESTE_E_SEGUINTES'],
    ['Todos', 'TODOS'],
  ]) {
    it(`CA3: no repetido, exclui com o alcance "${rotulo}"`, async () => {
      const app = await comDetalhe(SERIE);
      await tocar(app, 'Excluir');
      expect(alcances(app)).toEqual(['Somente este', 'Este e os seguintes', 'Todos']);

      await marcar(app, `input[value="${alcance}"]`);
      await tocar(app, 'Excluir');

      const pedido = await app.chamada(`${URL_DE_ESCRITA}/aula?alcance=${alcance}`);
      expect(pedido.request.method).toBe('DELETE');
    });
  }

  it('CA6: se a exclusão falha, mostra o erro e mantém a confirmação e a escolha', async () => {
    const app = await comDetalhe(SERIE);
    await tocar(app, 'Excluir');
    await marcar(app, 'input[value="TODOS"]');
    await tocar(app, 'Excluir');

    (await app.chamada(`${URL_DE_ESCRITA}/aula?alcance=TODOS`)).flush(
      { codigo: 'GOOGLE_INDISPONIVEL' },
      { status: 503, statusText: 'Service Unavailable' },
    );
    await app.assentar();

    expect(app.elemento('app-alerta')?.textContent).toContain('Não houve confirmação ao excluir.');
    expect(app.elemento<HTMLInputElement>('input[value="TODOS"]')!.checked).toBe(true);
    app.http.expectNone((pedido) => pedido.url === URL_DOS_EVENTOS);

    // Pode ter sido excluído: ao sair, a visão é consultada de novo.
    await tocar(app, 'Voltar');
    await tocar(app, 'Fechar');
    await responderEventos(app, DA_SEMANA, []);
    expect(eventosNaTela(app)).toEqual([]);
  });

  it('CA6: o evento que não existe mais só pode ser fechado, e a visão se atualiza', async () => {
    const app = await comDetalhe();
    await tocar(app, 'Excluir');
    await tocar(app, 'Excluir');

    (await app.chamada(`${URL_DE_ESCRITA}/aula`)).flush(
      { codigo: 'EVENTO_NAO_ENCONTRADO', detail: 'O evento não existe mais.' },
      { status: 404, statusText: 'Not Found' },
    );
    await app.assentar();

    expect(app.elemento('app-alerta')?.textContent).toContain('O evento não existe mais.');
    await tocar(app, 'Fechar');
    await responderEventos(app, DA_SEMANA, []);
    expect(folha(app)).toBeNull();
  });

  it('fechar sem mudar nada devolve o foco ao evento, sem consultar de novo', async () => {
    const app = await abrirComEventos({}, [AULA]);
    const alvo = await abrirEvento(app);

    await tocar(app, 'Fechar');

    expect(folha(app)).toBeNull();
    expect(document.activeElement).toBe(alvo);
    app.http.expectNone((pedido) => pedido.url === URL_DOS_EVENTOS);
  });
});
