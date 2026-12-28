import { SEMANA, URL_DOS_EVENTOS, evento } from '../../dados/testes/eventos';
import {
  DA_SEMANA,
  abrirAgenda,
  abrirComEventos,
  escolherVisao,
  eventosNaTela,
  responderEventos,
  responderSituacao,
  titulo,
  tocar,
} from '../../testes/tela';

const DO_MES = `${URL_DOS_EVENTOS}?inicio=2026-11-29&fim=2027-01-02`;
const entre = (inicio: string, fim: string) => `${URL_DOS_EVENTOS}?inicio=${inicio}&fim=${fim}`;

describe('Agenda: visões', () => {
  afterEach(() => sessionStorage.clear());

  it('CA2: abre na semana que começa no domingo e oferece Dia, Semana e Mês', async () => {
    const app = await abrirComEventos();

    const visoes = [...app.tela.querySelectorAll('app-seletor-de-visao label')];
    expect(visoes.map((item) => item.textContent?.trim())).toEqual(['Dia', 'Semana', 'Mês']);
    expect(titulo(app)).toBe('20 – 26 dez');
    const colunas = [...app.tela.querySelectorAll('app-grade-de-horas section.coluna')];
    expect(colunas).toHaveLength(7);
    expect(colunas[0].getAttribute('aria-label')).toBe('Domingo, 20 de dezembro');
  });

  it('CA2: a visão Dia mostra só o dia escolhido', async () => {
    const app = await abrirComEventos();

    await escolherVisao(app, 'Dia');

    expect(titulo(app)).toBe('Domingo, 20');
    expect(app.tela.querySelectorAll('app-grade-de-horas section.coluna')).toHaveLength(1);
    expect(eventosNaTela(app)).toEqual(['Reunião de alinhamento']);
    expect(app.texto).toContain('Google Meet');
  });

  it('CA3: avança, volta e retorna a hoje na semana', async () => {
    const app = await abrirComEventos();

    await tocar(app, 'Próxima semana');
    await responderEventos(app, entre('2026-12-27', '2027-01-02'), []);
    expect(titulo(app)).toBe('27 dez – 2 jan');

    await tocar(app, 'Semana anterior');
    await responderEventos(app);
    await tocar(app, 'Semana anterior');
    await responderEventos(app, entre('2026-12-13', '2026-12-19'), []);
    expect(titulo(app)).toBe('13 – 19 dez');

    await tocar(app, 'Hoje');
    await responderEventos(app);
    expect(titulo(app)).toBe('20 – 26 dez');
  });

  it('CA3: no Dia, só consulta de novo quando sai da semana', async () => {
    const app = await abrirComEventos();
    await escolherVisao(app, 'Dia');

    await tocar(app, 'Próximo dia');
    expect(titulo(app)).toBe('Segunda, 21');
    expect(eventosNaTela(app)).toEqual(['Viagem para a praia', 'Dentista']);
    app.http.expectNone((pedido) => pedido.url === URL_DOS_EVENTOS);

    await tocar(app, 'Dia anterior');
    await tocar(app, 'Dia anterior');
    await responderEventos(app, entre('2026-12-13', '2026-12-19'), []);
    expect(titulo(app)).toBe('Sábado, 19');
  });

  it('CA2 e CA3: o Mês consulta a grade inteira e avança de mês em mês', async () => {
    const app = await abrirComEventos();

    await escolherVisao(app, 'Mês');
    await responderEventos(app, DO_MES);
    expect(titulo(app)).toBe('Dezembro 2026');

    await tocar(app, 'Próximo mês');
    await responderEventos(app, entre('2026-12-27', '2027-02-06'), []);
    expect(titulo(app)).toBe('Janeiro 2027');
  });

  it('CA4: na semana aparecem todos os eventos, cada um com a cor do Google', async () => {
    const app = await abrirComEventos();

    expect(eventosNaTela(app).sort()).toEqual(
      [
        'Dentista',
        'Entrega do relatório',
        'Ligação com o contador',
        'Natal',
        'Plantão',
        'Plantão',
        'Reunião de alinhamento',
        'Viagem para a praia',
      ].sort(),
    );
    const cor = (texto: string) =>
      [...app.tela.querySelectorAll<HTMLElement>('app-evento')]
        .find((no) => no.textContent?.includes(texto))!
        .style.getPropertyValue('--cor-do-evento');
    expect(cor('Reunião')).toBe('#039be5');
    expect(cor('Natal')).toBe('#f4511e');
    expect(cor('Ligação')).toBe('var(--cor-destaque)');
  });

  it('CA4: no Mês do computador todos aparecem; num dia cheio, "+N mais" abre o dia', async () => {
    const cheio = ['um', 'dois', 'três', 'quatro'].map((id) => evento({ id, titulo: id }));
    const app = await abrirComEventos();
    await escolherVisao(app, 'Mês');
    await responderEventos(app, DO_MES, cheio);

    expect(eventosNaTela(app)).toEqual(['um', 'dois']);
    await tocar(app, '+2 mais em 21 de dezembro');
    await responderEventos(app, DA_SEMANA, cheio);

    expect(titulo(app)).toBe('Segunda, 21');
    expect(eventosNaTela(app)).toEqual(['um', 'dois', 'três', 'quatro']);
  });

  it('CA2 e CA4: no Mês do celular, o dia tocado lista os eventos dele', async () => {
    const app = await abrirComEventos({ computador: false });
    await escolherVisao(app, 'Mês');
    await responderEventos(app, DO_MES);

    expect(app.elemento('app-lista-do-dia h2')?.textContent?.trim()).toBe('Domingo, 20');
    expect(app.texto).toContain('1 evento');
    await tocar(app, '23 de dezembro, 3 eventos');

    expect(eventosNaTela(app, 'app-lista-do-dia')).toEqual([
      'Viagem para a praia',
      'Entrega do relatório',
      'Ligação com o contador',
    ]);
    expect(app.texto).toContain('3 eventos');
  });

  it('no celular não há o botão "Hoje"', async () => {
    const app = await abrirComEventos({ computador: false });

    await expect(tocar(app, 'Hoje')).rejects.toThrow();
  });

  it('CA5: durante a consulta, mostra carregando, sem eventos velhos nem "Nenhum"', async () => {
    const app = await abrirComEventos();

    await tocar(app, 'Próxima semana');

    expect(app.elemento('app-carregando-agenda')).not.toBeNull();
    expect(eventosNaTela(app)).toEqual([]);
    expect(app.texto).not.toContain('Nenhum');
  });

  it('CA5: na falha, mostra erro sem "Nenhum", e "Tentar de novo" repete a consulta', async () => {
    const app = await abrirAgenda();
    await responderSituacao(app, 'CONECTADA');
    (await app.chamada(DA_SEMANA)).flush(
      { codigo: 'GOOGLE_INDISPONIVEL' },
      { status: 503, statusText: 'Indisponível' },
    );
    await app.assentar();
    expect(app.elemento('app-estado-de-erro')).not.toBeNull();
    expect(app.texto).not.toContain('Nenhum');

    await tocar(app, 'Tentar de novo');
    await responderEventos(app);

    expect(eventosNaTela(app)).toContain('Dentista');
  });

  it('CA5: sem eventos, diz "Nenhum evento" do período que está na tela', async () => {
    const app = await abrirComEventos({}, []);
    expect(app.texto).toContain('Nenhum evento nesta semana');

    await escolherVisao(app, 'Dia');
    expect(app.texto).toContain('Nenhum evento neste dia');

    await escolherVisao(app, 'Mês');
    await responderEventos(app, DO_MES, []);
    expect(app.texto).toContain('Nenhum evento neste mês');
  });

  it('CA5: com eventos, não diz "Nenhum"', async () => {
    const app = await abrirComEventos({}, SEMANA);

    expect(app.texto).not.toContain('Nenhum');
  });
});
