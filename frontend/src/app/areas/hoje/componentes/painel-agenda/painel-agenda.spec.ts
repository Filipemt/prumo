import { URL_DA_SITUACAO } from '@areas/agenda/dados/testes/eventos';
import { URL_DO_RESUMO } from '@areas/financas/dados/testes/resumo';
import { URL_DAS_TAREFAS } from '@areas/tarefas/dados/testes/tarefas';
import { textoDe } from '@testes/texto';
import { DE_HOJE, URL_DE_HOJE, abrirHojeComAgenda } from '../../testes/agenda';
import { INDISPONIVEL } from '../../testes/hoje';

const VAZIO_OU_CONTAGEM = /nenhum|nada por aqui|\d+ eventos?/i;

describe('Hoje: painel Agenda', () => {
  afterEach(() => sessionStorage.clear());

  const meta = (painel: HTMLElement) => textoDe(painel.querySelector('app-cabecalho-do-painel p'));
  const conectarDe = (painel: HTMLElement) =>
    painel.querySelector<HTMLAnchorElement>('a[href="/api/conta/agenda/conectar"]');

  it('CA1: mostra os eventos de hoje, o do dia todo primeiro, sem "Em breve"', async () => {
    const { painel, titulos, conectar } = await abrirHojeComAgenda();

    await conectar();

    expect(titulos()).toEqual(['Feira do bairro', 'Dentista']);
    expect(textoDe(painel())).toContain('15:00 – 16:00');
    expect(meta(painel())).toBe('2 eventos');
    expect(textoDe(painel())).not.toContain('Em breve');
  });

  it('CA1: o que é de outro dia fica de fora, e um só se conta no singular', async () => {
    const { painel, titulos, conectar } = await abrirHojeComAgenda();

    await conectar([
      DE_HOJE[0],
      { ...DE_HOJE[1], id: 'amanha', inicio: '2026-12-21', fim: '2026-12-21' },
    ]);

    expect(titulos()).toEqual(['Dentista']);
    expect(meta(painel())).toBe('1 evento');
  });

  it('o evento do painel não é botão: não se edita nem exclui por aqui', async () => {
    const { app, painel, conectar, acionar } = await abrirHojeComAgenda();
    await conectar();
    const item = painel().querySelector<HTMLElement>('app-evento')!;

    await acionar(item);

    expect(item.getAttribute('role')).toBeNull();
    expect(item.getAttribute('tabindex')).toBeNull();
    expect(app.elemento('dialog')).toBeNull();
  });

  for (const [situacao, titulo] of [
    ['DESCONECTADA', 'Conecte sua agenda'],
    ['RECONECTAR', 'Reconecte sua agenda'],
  ] as const) {
    it(`CA2: com a agenda ${situacao}, vejo como conectar`, async () => {
      const { app, painel, situar } = await abrirHojeComAgenda();

      await situar(situacao);

      expect(textoDe(painel())).toContain(titulo);
      expect(textoDe(conectarDe(painel()))).toBe('Conectar Google Agenda');
      expect(textoDe(painel())).not.toMatch(VAZIO_OU_CONTAGEM);
      app.http.expectNone(URL_DE_HOJE);
    });
  }

  it('CA2: acesso perdido descoberto na consulta leva a conectar de novo', async () => {
    const { app, painel, situar } = await abrirHojeComAgenda();
    await situar('CONECTADA');

    (await app.chamada(URL_DE_HOJE)).flush(
      { codigo: 'AGENDA_RECONECTAR' },
      { status: 409, statusText: 'Conflict' },
    );
    await app.assentar();

    expect(textoDe(painel())).toContain('Reconecte sua agenda');
    expect(conectarDe(painel())).not.toBeNull();
  });

  it('CA4 carregando: esqueleto e anúncio enquanto a conexão e os eventos não chegam', async () => {
    const { painel, situar } = await abrirHojeComAgenda();
    const carregando = () => {
      expect(painel().querySelector('app-esqueleto')).not.toBeNull();
      expect(textoDe(painel().querySelector('[role=status]'))).toBe('Carregando Agenda');
      expect(textoDe(painel())).not.toMatch(VAZIO_OU_CONTAGEM);
      expect(conectarDe(painel())).toBeNull();
    };

    carregando();
    await situar('CONECTADA');
    carregando();
  });

  it('CA4 vazio: "Nenhum evento hoje", sem contagem', async () => {
    const { painel, conectar } = await abrirHojeComAgenda();

    await conectar([]);

    expect(textoDe(painel().querySelector('app-vazio-compacto'))).toBe('Nenhum evento hoje');
    expect(textoDe(painel())).not.toMatch(/\d+ eventos?/);
  });

  it('CA4 erro: sem saber da conexão, "Tentar de novo" repete só a agenda', async () => {
    const { app, situacaoPedida, painel, acionar } = await abrirHojeComAgenda();
    const outros = () => [
      textoDe(app.elemento('section.tarefas')),
      textoDe(app.elemento('section.dinheiro')),
    ];
    const antes = outros();

    situacaoPedida.flush(null, INDISPONIVEL);
    await app.assentar();

    expect(textoDe(painel())).not.toMatch(VAZIO_OU_CONTAGEM);
    expect(conectarDe(painel())).toBeNull();
    expect(outros()).toEqual(antes);

    await acionar(painel().querySelector<HTMLElement>('app-erro-compacto button')!);

    const chamadas = app.http.match(() => true);
    expect(chamadas.map((chamada) => chamada.request.url)).toEqual([URL_DA_SITUACAO]);
    app.http.expectNone(URL_DAS_TAREFAS);
    app.http.expectNone(URL_DO_RESUMO);
  });

  it('CA4 erro: com o Google fora do ar, "Tentar de novo" consulta os eventos e os mostra', async () => {
    const { app, painel, situar, responder, titulos, acionar } = await abrirHojeComAgenda();
    await situar('CONECTADA');
    (await app.chamada(URL_DE_HOJE)).flush(
      { codigo: 'GOOGLE_INDISPONIVEL' },
      { status: 503, statusText: 'Service Unavailable' },
    );
    await app.assentar();
    expect(textoDe(painel())).not.toMatch(VAZIO_OU_CONTAGEM);

    await acionar(painel().querySelector<HTMLElement>('app-erro-compacto button')!);
    await responder();

    expect(titulos()).toHaveLength(2);
  });

  it('CA5: os eventos não entram no "Feito hoje"', async () => {
    const { app, conectar } = await abrirHojeComAgenda();
    const progresso = () => textoDe(app.elemento('app-barra-de-progresso'));
    const antes = progresso();

    await conectar();

    expect(antes).toBe('Feito hoje 1 de 5');
    expect(progresso()).toBe(antes);
  });
});
