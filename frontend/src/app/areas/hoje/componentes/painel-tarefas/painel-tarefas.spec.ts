import { TAREFAS, URL_DAS_TAREFAS, DIA, diaria } from '@areas/tarefas/dados/testes/tarefas';
import { textoDe } from '@testes/texto';
import { INDISPONIVEL, abrirHoje } from '../../testes/hoje';

const VAZIO_OU_CONTAGEM = /nenhum|nada por aqui|\d+ de \d+/i;

describe('Hoje: painel Tarefas', () => {
  afterEach(() => sessionStorage.clear());

  it('CA1: lista as tarefas, indicando as diárias e o prazo das avulsas, sem "Em breve"', async () => {
    const { painel, linhas, responder } = await abrirHoje();

    await responder();

    expect(linhas().map(textoDe)).toEqual([
      'Beber água Diária',
      'Alongar Diária',
      'Ler 10 páginas Diária',
      'Pagar o aluguel até 29 dez',
      'Comprar lâmpada',
    ]);
    expect(textoDe(painel())).not.toContain('Em breve');
  });

  it('CA2: marco e desmarco sem sair de Hoje', async () => {
    const { app, caixa, acionar, responder } = await abrirHoje();
    await responder();

    await acionar(caixa('Alongar'));
    const marcar = await app.chamada(`${URL_DAS_TAREFAS}/2/conclusoes/${DIA}`);
    expect(marcar.request.method).toBe('PUT');
    expect(caixa('Alongar').checked).toBe(true);
    marcar.flush(diaria(2, 'Alongar', true));
    await app.assentar();

    await acionar(caixa('Alongar'));
    const desmarcar = await app.chamada(`${URL_DAS_TAREFAS}/2/conclusoes/${DIA}`);
    expect(desmarcar.request.method).toBe('DELETE');
    desmarcar.flush(diaria(2, 'Alongar'));
    await app.assentar();

    expect(caixa('Alongar').checked).toBe(false);
    expect(app.router.url).toBe('/');
  });

  it('CA2: se a API recusar a marcação, ela volta e o painel avisa', async () => {
    const { app, painel, caixa, acionar, responder } = await abrirHoje();
    await responder();

    await acionar(caixa('Alongar'));
    (await app.chamada(`${URL_DAS_TAREFAS}/2/conclusoes/${DIA}`)).flush(null, INDISPONIVEL);
    await app.assentar();

    expect(caixa('Alongar').checked).toBe(false);
    expect(textoDe(painel().querySelector('[role=alert]'))).toContain(
      'Não foi possível marcar “Alongar”.',
    );
  });

  it('CA3: "Feito hoje" e o painel mostram a mesma contagem, também depois de marcar', async () => {
    const { painel, progresso, caixa, acionar, responder } = await abrirHoje();
    await responder();
    const meta = () => textoDe(painel().querySelector('app-cabecalho-do-painel .texto'));

    expect(meta()).toBe('1 de 5 feitas');
    expect(textoDe(progresso())).toBe('Feito hoje 1 de 5');

    await acionar(caixa('Pagar o aluguel'));

    expect(meta()).toBe('2 de 5 feitas');
    expect(textoDe(progresso())).toBe('Feito hoje 2 de 5');
  });

  it('CA6 carregando: esqueleto e anúncio, sem contagem nem vazio', async () => {
    const { app, painel, progresso } = await abrirHoje();

    expect(painel().querySelector('app-esqueleto')).not.toBeNull();
    expect(textoDe(painel().querySelector('[role=status]'))).toBe('Carregando Tarefas');
    expect(textoDe(painel())).not.toMatch(VAZIO_OU_CONTAGEM);
    expect(progresso()).toBeNull();
    expect(app.elemento('app-cabecalho-de-tela app-esqueleto')).not.toBeNull();
  });

  it('CA6 vazio: "Nenhuma tarefa para hoje", sem contagem', async () => {
    const { painel, progresso, responder } = await abrirHoje();

    await responder({ ...TAREFAS, diarias: [], avulsas: [] });

    expect(textoDe(painel().querySelector('app-vazio-compacto'))).toBe('Nenhuma tarefa para hoje');
    expect(textoDe(painel())).not.toMatch(/\d+ de \d+/);
    expect(progresso()).toBeNull();
  });

  it('CA6 erro: "Tentar de novo" repete só as tarefas, sem afetar os outros painéis', async () => {
    const { app, pedido, painel, progresso, linhas, acionar } = await abrirHoje();
    const dinheiro = () => textoDe(app.elemento('section.dinheiro'));
    const antes = dinheiro();

    pedido.flush(null, INDISPONIVEL);
    await app.assentar();

    expect(textoDe(painel().querySelector('app-erro-compacto'))).toContain('Tentar de novo');
    expect(textoDe(painel())).not.toMatch(VAZIO_OU_CONTAGEM);
    expect(progresso()).toBeNull();
    expect(dinheiro()).toBe(antes);

    await acionar(painel().querySelector<HTMLElement>('app-erro-compacto button')!);
    const chamadas = app.http.match(() => true);
    expect(chamadas.map((chamada) => chamada.request.url)).toEqual([URL_DAS_TAREFAS]);
    chamadas[0].flush(TAREFAS);
    await app.assentar();

    expect(linhas()).toHaveLength(5);
  });

  it('CA7: o título longo aparece inteiro, como texto', async () => {
    const { painel, linhas, responder } = await abrirHoje();
    const titulo = `<img src=x> ${'palavra'.repeat(27)}`;

    await responder({ ...TAREFAS, diarias: [diaria(1, titulo)], avulsas: [] });

    expect(textoDe(linhas()[0])).toContain(titulo);
    expect(painel().querySelector('img')).toBeNull();
  });
});
