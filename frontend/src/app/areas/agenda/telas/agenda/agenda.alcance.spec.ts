import {
  SERIE,
  URL_DE_ESCRITA,
  alcances,
  comEdicao,
  folha,
  marcar,
  preencher,
  tituloDaFolha,
  valorDe,
} from '../../testes/evento';
import { tocar } from '../../testes/tela';

describe('Agenda: editar evento repetido', () => {
  afterEach(() => sessionStorage.clear());

  for (const alcance of ['SOMENTE_ESTE', 'ESTE_E_SEGUINTES', 'TODOS']) {
    it(`CA3: salva a edição com o alcance ${alcance}`, async () => {
      const app = await comEdicao(SERIE);
      await preencher(app, 'titulo', 'Conversação');

      await tocar(app, 'Salvar');

      expect(tituloDaFolha(app)).toBe('Salvar em quais eventos?');
      expect(alcances(app)).toEqual(['Somente este', 'Este e os seguintes', 'Todos']);
      app.http.expectNone((pedido) => pedido.method === 'PUT');
      await marcar(app, `input[value="${alcance}"]`);
      await tocar(app, 'Salvar');
      const pedido = await app.chamada(`${URL_DE_ESCRITA}/aula?alcance=${alcance}`);
      expect(pedido.request.body).toMatchObject({ titulo: 'Conversação', repeticao: null });
    });
  }

  it('CA3: "Este e os seguintes" avisa, antes de salvar, o que será desfeito', async () => {
    const app = await comEdicao(SERIE);
    await tocar(app, 'Salvar');
    const aviso = () => app.elemento('.desfeitas')!.textContent!.trim();
    expect(aviso()).toBe('');

    await marcar(app, 'input[value="ESTE_E_SEGUINTES"]');
    expect(aviso()).toBe(
      'As alterações feitas individualmente nos eventos seguintes serão desfeitas.',
    );
    app.http.expectNone((pedido) => pedido.method === 'PUT');

    await marcar(app, 'input[value="TODOS"]');
    expect(aviso()).toBe('');
  });

  it('CA3: mudando a repetição, não oferece "Somente este"', async () => {
    const app = await comEdicao(SERIE);
    await preencher(app, 'repeticao', 'DIARIA');

    await tocar(app, 'Salvar');

    expect(alcances(app)).toEqual(['Este e os seguintes', 'Todos']);
    await tocar(app, 'Salvar');
    const pedido = await app.chamada(`${URL_DE_ESCRITA}/aula?alcance=ESTE_E_SEGUINTES`);
    expect(pedido.request.body).toMatchObject({ repeticao: 'DIARIA' });
  });

  it('CA6: "Voltar" e uma falha mantêm o que foi digitado', async () => {
    const app = await comEdicao(SERIE);
    await preencher(app, 'titulo', 'Conversação');
    await tocar(app, 'Salvar');
    await tocar(app, 'Voltar');
    expect(valorDe(app, 'titulo')).toBe('Conversação');

    await tocar(app, 'Salvar');
    await tocar(app, 'Salvar');
    (await app.chamada(`${URL_DE_ESCRITA}/aula?alcance=SOMENTE_ESTE`)).flush(
      { erros: { titulo: 'Use no máximo 1024 caracteres.' } },
      { status: 400, statusText: 'Bad Request' },
    );
    await app.assentar();

    expect(folha(app)).not.toBeNull();
    expect(tituloDaFolha(app)).toBe('Editar evento');
    expect(valorDe(app, 'titulo')).toBe('Conversação');
  });
});
