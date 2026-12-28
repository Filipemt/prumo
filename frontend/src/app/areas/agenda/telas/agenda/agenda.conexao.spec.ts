import { URL_DA_SITUACAO, URL_DOS_EVENTOS } from '../../dados/testes/eventos';
import {
  DA_SEMANA,
  abrirAgenda,
  abrirComEventos,
  responderSituacao,
  tocar,
} from '../../testes/tela';

const conectar = (app: Awaited<ReturnType<typeof abrirAgenda>>) =>
  app.elemento<HTMLAnchorElement>('a[href="/api/conta/agenda/conectar"]');

describe('Agenda: conexão', () => {
  afterEach(() => sessionStorage.clear());

  for (const situacao of ['DESCONECTADA', 'RECONECTAR'] as const) {
    it(`CA1: com a situação ${situacao}, mostra "Conectar Google Agenda"`, async () => {
      const app = await abrirAgenda();

      await responderSituacao(app, situacao);

      expect(conectar(app)?.textContent?.trim()).toBe('Conectar Google Agenda');
      expect(app.elemento('app-conectar-agenda h2')?.textContent).toBe(
        situacao === 'RECONECTAR' ? 'Reconecte sua agenda' : 'Conecte sua agenda',
      );
      expect(app.elemento('app-seletor-de-visao')).toBeNull();
      app.http.expectNone((pedido) => pedido.url.startsWith(URL_DOS_EVENTOS));
    });
  }

  for (const codigo of ['AGENDA_DESCONECTADA', 'AGENDA_RECONECTAR']) {
    it(`CA1: o 409 ${codigo} da consulta leva ao botão de conectar`, async () => {
      const app = await abrirAgenda();
      await responderSituacao(app, 'CONECTADA');

      (await app.chamada(DA_SEMANA)).flush({ codigo }, { status: 409, statusText: 'Conflict' });
      await app.assentar();

      expect(conectar(app)).not.toBeNull();
      expect(app.elemento('app-estado-de-erro')).toBeNull();
      expect(app.elemento('app-seletor-de-visao')).toBeNull();
      expect(app.elemento('app-troca-de-mes')).toBeNull();
    });
  }

  for (const [resultado, mensagem] of [
    ['cancelada', 'A conexão foi cancelada.'],
    ['outra_conta', 'Essa não é a conta com que você entrou no Prumo.'],
    ['indisponivel', 'A conexão com o Google Agenda não está disponível agora.'],
    ['falha', 'Não foi possível conectar.'],
  ]) {
    it(`na volta do Google com "${resultado}", diz o que houve e limpa o endereço`, async () => {
      const app = await abrirAgenda({ url: `/agenda?conexao=${resultado}` });
      await responderSituacao(app, 'DESCONECTADA');

      expect(app.elemento('app-alerta')?.textContent).toContain(mensagem);
      expect(conectar(app)).not.toBeNull();
      expect(app.router.url).toBe('/agenda');
    });
  }

  it('na volta com "conectada" ou um valor desconhecido, não há aviso', async () => {
    for (const resultado of ['conectada', 'toString']) {
      const app = await abrirAgenda({ url: `/agenda?conexao=${resultado}` });
      await responderSituacao(app, 'DESCONECTADA');

      expect(app.elemento('app-alerta')).toBeNull();
    }
  });

  it('CA5: enquanto consulta a situação, mostra carregando, sem botão nem "Nenhum"', async () => {
    const app = await abrirAgenda();

    expect(app.elemento('app-carregando-agenda')).not.toBeNull();
    expect(app.texto).toContain('Carregando Agenda');
    expect(app.texto).not.toContain('Nenhum');
    expect(conectar(app)).toBeNull();
  });

  it('CA5: se a situação falha, "Tentar de novo" consulta outra vez', async () => {
    const app = await abrirAgenda();
    (await app.chamada(URL_DA_SITUACAO)).flush(null, { status: 500, statusText: 'Erro' });
    await app.assentar();
    expect(app.elemento('app-estado-de-erro')).not.toBeNull();
    expect(app.texto).not.toContain('Nenhum');
    expect(conectar(app)).toBeNull();

    await tocar(app, 'Tentar de novo');
    await responderSituacao(app, 'CONECTADA');

    await app.chamada(DA_SEMANA);
  });

  it('CA2: conectada, não mostra o botão de conectar', async () => {
    const app = await abrirComEventos();

    expect(conectar(app)).toBeNull();
  });
});
