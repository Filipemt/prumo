import { SEMANA, URL_DOS_EVENTOS, evento } from '../../dados/testes/eventos';
import {
  DA_SEMANA,
  abrirAgenda,
  abrirComEventos,
  escolherVisao,
  eventosNaTela,
  responderEventos,
  responderSituacao,
  tocar,
} from '../../testes/tela';

const DO_MES = `${URL_DOS_EVENTOS}?inicio=2026-11-29&fim=2027-01-02`;
const horario = (id: string, inicio: string, fim: string) =>
  evento({ id, titulo: id, inicio: `${inicio}:00-03:00`, fim: `${fim}:00-03:00` });

/** Agora são 10:40 de 20/12. */
const DE_HOJE = [
  horario('Plantão', '2026-12-19T22:00', '2026-12-20T02:00'),
  horario('Café', '2026-12-20T08:00', '2026-12-20T09:00'),
  horario('Tarde', '2026-12-20T15:00', '2026-12-20T16:00'),
];

/** A lista do dia na ordem da tela, com a linha do agora entre os eventos. */
const lista = (app: Awaited<ReturnType<typeof abrirAgenda>>) =>
  [...app.tela.querySelectorAll('app-lista-do-dia li')].map((item) =>
    (item.querySelector('.titulo') ?? item).textContent?.trim(),
  );

async function noMesDoCelular(eventos = DE_HOJE) {
  const app = await abrirComEventos({ computador: false }, eventos);
  await escolherVisao(app, 'Mês');
  await responderEventos(app, DO_MES, eventos);
  return app;
}

describe('Agenda: o agora', () => {
  afterEach(() => {
    vi.useRealTimers();
    sessionStorage.clear();
  });

  it('na lista do dia, o que começou na véspera fica antes da linha do agora', async () => {
    const app = await noMesDoCelular();

    expect(lista(app)).toEqual(['Plantão', 'Café', '10:40', 'Tarde']);
  });

  it('a linha do agora separa só os com horário de hoje que ainda vão começar', async () => {
    // Fora de ordem de propósito. Agora são 10:40 de 20/12.
    const app = await noMesDoCelular([
      horario('Começa depois', '2026-12-20T15:00', '2026-12-20T16:00'),
      horario('Começa agora', '2026-12-20T10:40', '2026-12-20T11:00'),
      horario('Começou hoje e termina depois', '2026-12-20T09:00', '2026-12-20T12:00'),
      horario('Começou ontem e termina hoje', '2026-12-19T22:00', '2026-12-20T02:00'),
      horario('Começou ontem e termina depois', '2026-12-19T23:00', '2026-12-20T13:00'),
      horario('24 h desde ontem', '2026-12-19T11:00', '2026-12-20T11:00'),
      horario('24 h a partir de hoje cedo', '2026-12-20T06:00', '2026-12-21T06:00'),
      horario('24 h a partir de hoje mais tarde', '2026-12-20T11:00', '2026-12-21T11:00'),
      horario('Mais de 24 h a partir de hoje à noite', '2026-12-20T18:00', '2026-12-22T20:00'),
      evento({
        id: 'Dia inteiro',
        titulo: 'Dia inteiro',
        diaInteiro: true,
        inicio: '2026-12-20',
        fim: '2026-12-20',
      }),
    ]);

    expect(lista(app)).toEqual([
      // A faixa fica no topo, sem contar para a linha, mesmo quando começa mais tarde.
      '24 h desde ontem',
      '24 h a partir de hoje cedo',
      '24 h a partir de hoje mais tarde',
      'Mais de 24 h a partir de hoje à noite',
      'Dia inteiro',
      'Começou ontem e termina hoje',
      'Começou ontem e termina depois',
      'Começou hoje e termina depois',
      'Começa agora',
      '10:40',
      'Começa depois',
    ]);
  });

  for (const inicio of ['21:45', '21:55']) {
    it(`CA4: o evento curto das ${inicio} às 22:00 não passa do fim da grade`, async () => {
      const curto = [horario('Curto', `2026-12-20T${inicio}`, '2026-12-20T22:00')];
      const app = await abrirComEventos({}, curto);

      const { top, height } = app.elemento('app-grade-de-horas li')!.style;

      expect(parseFloat(top) + parseFloat(height)).toBeLessThanOrEqual(100.001);
    });
  }

  for (const vazio of ['', '   ']) {
    it(`CA4: o evento de título "${vazio}" aparece como "(Sem título)" em toda forma`, async () => {
      const semTitulo = [
        { ...horario('a', '2026-12-20T09:00', '2026-12-20T10:00'), titulo: vazio },
        evento({
          id: 'b',
          titulo: vazio,
          diaInteiro: true,
          inicio: '2026-12-20',
          fim: '2026-12-20',
        }),
      ];
      const titulos = (app: Awaited<ReturnType<typeof abrirAgenda>>) => eventosNaTela(app);

      const app = await abrirComEventos({ computador: false }, semTitulo);
      // Barra e bloco da semana.
      expect(titulos(app)).toEqual(['(Sem título)', '(Sem título)']);
      await escolherVisao(app, 'Mês');
      await responderEventos(app, DO_MES, semTitulo);
      // Cartão da lista do dia.
      expect(titulos(app)).toEqual(['(Sem título)', '(Sem título)']);

      const computador = await abrirComEventos({}, semTitulo);
      await escolherVisao(computador, 'Mês');
      await responderEventos(computador, DO_MES, semTitulo);
      // Barra e linha do mês; o texto é o que o leitor de tela lê.
      expect(titulos(computador)).toEqual(['(Sem título)', '(Sem título)']);
    });
  }

  it('na lista de outro dia não há linha do agora', async () => {
    const app = await noMesDoCelular([horario('Aula', '2026-12-21T15:00', '2026-12-21T16:00')]);

    await tocar(app, '21 de dezembro, 1 evento');

    expect(lista(app)).toEqual(['Aula']);
  });

  for (const visao of ['Semana', 'Dia'] as const) {
    it(`na visão ${visao}, a linha do agora fica na coluna de hoje, com a hora`, async () => {
      // Só a reunião, para a grade não se esticar além de 07:00–22:00.
      const app = await abrirComEventos({}, SEMANA.slice(0, 1));
      await escolherVisao(app, visao);

      const colunas = [...app.tela.querySelectorAll('app-grade-de-horas section.coluna')];
      expect(colunas.map((coluna) => coluna.querySelector('.agora') !== null)).toEqual(
        colunas.map((_, i) => i === 0),
      );
      const linha = app.elemento('app-grade-de-horas .agora')!;
      // 10:40 numa grade de 07:00 a 22:00: 220 dos 900 minutos.
      expect(parseFloat(linha.style.top)).toBeCloseTo((220 / 900) * 100, 3);
      expect(app.elemento('.hora-de-agora')?.textContent?.trim()).toBe('10:40');
    });
  }

  it('noutra semana não há linha do agora', async () => {
    const app = await abrirComEventos();

    await tocar(app, 'Próxima semana');
    await responderEventos(app, `${URL_DOS_EVENTOS}?inicio=2026-12-27&fim=2027-01-02`, []);

    expect(app.elemento('app-grade-de-horas .agora')).toBeNull();
    expect(app.elemento('.hora-de-agora')).toBeNull();
  });

  it('a linha do agora acompanha o relógio', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
    let agora = new Date('2026-12-20T13:40:00Z');
    const app = await abrirAgenda({ relogio: () => agora });
    await responderSituacao(app, 'CONECTADA');
    await responderEventos(app);

    agora = new Date('2026-12-20T13:41:00Z');
    vi.advanceTimersByTime(60_000);
    await app.assentar();

    expect(app.elemento('.hora-de-agora')?.textContent?.trim()).toBe('10:41');
  });

  it('CA3: a resposta atrasada de um período não sobrescreve o que está na tela', async () => {
    const app = await abrirAgenda();
    await responderSituacao(app, 'CONECTADA');
    const atrasada = await app.chamada(DA_SEMANA);

    await tocar(app, 'Próxima semana');
    await responderEventos(app, `${URL_DOS_EVENTOS}?inicio=2026-12-27&fim=2027-01-02`, []);

    expect(atrasada.cancelled).toBe(true);
    expect(eventosNaTela(app)).toEqual([]);
  });

  it('no mês, quem vira a noite aparece no segundo dia a partir de 00:00', async () => {
    const app = await abrirComEventos({}, DE_HOJE);
    await escolherVisao(app, 'Mês');
    await responderEventos(app, DO_MES, DE_HOJE);

    const horas = [...app.tela.querySelectorAll('app-evento.linha')]
      .filter((no) => no.textContent?.includes('Plantão'))
      .map((no) => no.querySelector('.hora')?.textContent?.trim());
    expect(horas).toEqual(['22:00', '00:00']);
  });

  it('as barras e as linhas do mês dizem os dias ao leitor de tela', async () => {
    const app = await abrirComEventos();
    const lido = (seletor: string, titulo: string) =>
      [...app.tela.querySelectorAll(seletor)]
        .find((no) => no.textContent?.includes(titulo))
        ?.querySelector('.so-leitor')
        ?.textContent?.trim();

    expect(lido('app-evento.barra', 'Viagem')).toBe(', de 21 de dezembro a 23 de dezembro');
    expect(lido('app-evento.barra', 'Natal')).toBe(', 25 de dezembro');
    await escolherVisao(app, 'Mês');
    await responderEventos(app, DO_MES);
    expect(lido('app-evento.linha', 'Dentista')).toBe(', 21 de dezembro');
  });
});
