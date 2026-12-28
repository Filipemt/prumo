import {
  URL_DAS_CATEGORIAS,
  CATEGORIAS,
  URL_DOS_LANCAMENTOS,
} from '@areas/financas/testes/formulario';
import { RESUMO, URL_DO_RESUMO } from '@areas/financas/dados/testes/resumo';
import { DIA, TAREFAS, URL_DAS_TAREFAS, avulsa, diaria } from '@areas/tarefas/dados/testes/tarefas';
import { textoDe } from '@testes/texto';
import { INDISPONIVEL, abrirHoje } from '../../testes/hoje';
import { DE_HOJE, URL_DE_HOJE, abrirHojeComAgenda } from '../../testes/agenda';

async function abrirEscolha() {
  const hoje = await abrirHoje();
  await hoje.responder();
  const { app, acionar } = hoje;
  const botaoDoTopo = () => app.elemento<HTMLButtonElement>('app-cabecalho-de-tela button')!;
  await acionar(botaoDoTopo());
  const dialogo = () => app.elemento('dialog');
  const botao = (inicio: string) =>
    [...dialogo()!.querySelectorAll('button')].find((b) => textoDe(b).startsWith(inicio))!;
  const campo = <T extends HTMLElement = HTMLInputElement>(seletor: string) =>
    dialogo()!.querySelector<T & { value: string }>(seletor)!;
  const digitar = async (seletor: string, valor: string, evento = 'input') => {
    const controle = campo(seletor);
    controle.value = valor;
    controle.dispatchEvent(new Event(evento, { bubbles: true }));
    await app.assentar();
  };
  return { ...hoje, botaoDoTopo, dialogo, botao, campo, digitar };
}

async function abrirNovaTarefa() {
  const escolha = await abrirEscolha();
  await escolha.acionar(escolha.botao('Tarefa'));
  const salvar = () => escolha.acionar(escolha.campo<HTMLButtonElement>('button[type="submit"]'));
  return { ...escolha, salvar };
}

describe('Hoje: Adicionar', () => {
  afterEach(() => sessionStorage.clear());

  it('sem a agenda conectada, oferece Gasto e Tarefa, sem Evento', async () => {
    const { dialogo } = await abrirEscolha();

    expect(textoDe(dialogo()!.querySelector('h2'))).toBe('Adicionar');
    expect([...dialogo()!.querySelectorAll('app-opcao-de-adicionar button')].map(textoDe)).toEqual([
      'Gasto Lançar um valor que saiu',
      'Tarefa Diária ou avulsa',
    ]);
  });

  it('o "+" da barra do celular abre a mesma escolha', async () => {
    const { app, acionar, responder } = await abrirHoje();
    await responder();

    await acionar(app.elemento('button[appBotaoAdicionar]')!);

    expect(textoDe(app.elemento('dialog h2'))).toBe('Adicionar');
  });

  it('CA4: crio uma avulsa com prazo sem sair de Hoje, e o painel é atualizado', async () => {
    const tela = await abrirNovaTarefa();
    const { app, digitar, salvar, linhas, progresso, botaoDoTopo } = tela;

    await digitar('[name="titulo"]', '  Ligar para o dentista ');
    await digitar('input[type="date"]', '2026-12-30');
    await salvar();
    const pedido = await app.chamada(URL_DAS_TAREFAS);
    expect(pedido.request.body).toEqual({
      tipo: 'AVULSA',
      titulo: 'Ligar para o dentista',
      prazo: '2026-12-30',
    });
    pedido.flush(avulsa(9, 'Ligar para o dentista', '2026-12-30'));
    await app.assentar();

    expect(tela.dialogo()).toBeNull();
    expect(textoDe(linhas().at(-1))).toBe('Ligar para o dentista até 30 dez');
    expect(textoDe(progresso())).toBe('Feito hoje 1 de 6');
    expect(textoDe(app.elemento('app-adicionar-de-hoje [aria-live]'))).toBe('Tarefa salva');
    expect(document.activeElement).toBe(botaoDoTopo());
    expect(app.router.url).toBe('/');
  });

  it('CA4: a avulsa nasce sem prazo, e o seletor não oferece dias passados', async () => {
    const { app, campo, digitar, salvar } = await abrirNovaTarefa();

    expect(campo('input[type="date"]').getAttribute('min')).toBe(DIA);
    await digitar('[name="titulo"]', 'Comprar pão');
    await salvar();

    expect((await app.chamada(URL_DAS_TAREFAS)).request.body.prazo).toBeNull();
  });

  it('CA4: a diária não tem prazo, mesmo com um escolhido antes', async () => {
    const { app, campo, digitar, acionar, salvar, dialogo } = await abrirNovaTarefa();
    await digitar('[name="titulo"]', 'Meditar');
    await digitar('input[type="date"]', '2026-12-30');

    await acionar(campo('input[value="DIARIA"]'));
    expect(dialogo()!.querySelector('input[type="date"]')).toBeNull();
    await salvar();

    const pedido = await app.chamada(URL_DAS_TAREFAS);
    expect(pedido.request.body).toEqual({ tipo: 'DIARIA', titulo: 'Meditar', prazo: null });
    pedido.flush(diaria(9, 'Meditar'));
  });

  it('CA4: sem título, aponta o campo e não envia', async () => {
    const { app, dialogo, campo, digitar, salvar } = await abrirNovaTarefa();
    await digitar('[name="titulo"]', '   ');

    await salvar();

    expect(textoDe(dialogo())).toContain('Escreva o título da tarefa.');
    expect(campo('[name="titulo"]').getAttribute('aria-invalid')).toBe('true');
    app.http.expectNone(URL_DAS_TAREFAS);
  });

  it('CA4: prazo anterior a hoje e título longo demais são recusados sem envio', async () => {
    const { app, dialogo, digitar, salvar } = await abrirNovaTarefa();
    await digitar('[name="titulo"]', 'a'.repeat(201));
    await digitar('input[type="date"]', '2026-12-26');

    await salvar();

    expect(textoDe(dialogo())).toContain('Use até 200 caracteres.');
    expect(textoDe(dialogo())).toContain('O prazo não pode ser uma data passada.');
    app.http.expectNone(URL_DAS_TAREFAS);
  });

  it('CA4: a recusa da API aparece junto do campo', async () => {
    const { app, dialogo, digitar, salvar } = await abrirNovaTarefa();
    await digitar('[name="titulo"]', 'Comprar pão');
    await salvar();

    (await app.chamada(URL_DAS_TAREFAS)).flush(
      { erros: { prazo: 'O prazo não pode ser anterior a hoje.' } },
      { status: 400, statusText: 'Bad Request' },
    );
    await app.assentar();

    expect(textoDe(dialogo())).toContain('O prazo não pode ser anterior a hoje.');
    expect(dialogo()!.querySelector('app-alerta')).toBeNull();
  });

  it('CA4: falha ao salvar mantém o que escrevi, e um segundo envio não se repete', async () => {
    const { app, dialogo, campo, digitar, salvar } = await abrirNovaTarefa();
    await digitar('[name="titulo"]', 'Comprar pão');
    await salvar();
    await salvar();

    const pedidos = app.http.match(URL_DAS_TAREFAS);
    expect(pedidos).toHaveLength(1);
    pedidos[0].flush(null, INDISPONIVEL);
    await app.assentar();

    expect(textoDe(dialogo()!.querySelector('app-alerta'))).toContain(
      'Não foi possível salvar a tarefa',
    );
    expect(campo('[name="titulo"]').value).toBe('Comprar pão');
  });

  it('CA4: com o envio em curso, Cancelar e Esc não fecham a folha', async () => {
    const { app, dialogo, botao, acionar, digitar, salvar } = await abrirNovaTarefa();
    await digitar('[name="titulo"]', 'Comprar pão');
    await salvar();
    const pedido = await app.chamada(URL_DAS_TAREFAS);

    await acionar(botao('Cancelar'));
    dialogo()!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await app.assentar();

    expect(textoDe(dialogo()?.querySelector('h2'))).toBe('Nova tarefa');
    // Por continuar aberta, a falha que chega depois é vista.
    pedido.flush(null, INDISPONIVEL);
    await app.assentar();
    expect(textoDe(dialogo()!.querySelector('app-alerta'))).toContain(
      'Não foi possível salvar a tarefa',
    );
  });

  it('CA5: o gasto que falha depois de a folha fechar é avisado em Hoje', async () => {
    const { app, acionar, botao, dialogo, digitar } = await abrirEscolha();
    await acionar(botao('Gasto'));
    (await app.chamada(URL_DAS_CATEGORIAS)).flush(CATEGORIAS);
    await app.assentar();
    await digitar('[name="valor"]', '10,00');
    await digitar('[name="categoriaId"]', '1', 'change');
    await acionar(botao('Salvar'));
    const pedido = await app.chamada(URL_DOS_LANCAMENTOS);
    await acionar(botao('Cancelar'));
    expect(dialogo()).toBeNull();

    pedido.flush(null, INDISPONIVEL);
    await app.assentar();
    (await app.chamada(URL_DO_RESUMO)).flush(RESUMO);
    await app.assentar();

    const aviso = () => app.elemento('app-adicionar-de-hoje app-envios-falhos [role=alert]');
    expect(textoDe(aviso())).toContain('não houve confirmação ao salvar.');
    await acionar(aviso()!.querySelector('button')!);
    expect(aviso()).toBeNull();
    expect(document.activeElement).toBe(app.elemento('h1'));
  });

  it('CA5: "Gasto" abre o lançamento, e o painel Dinheiro é atualizado ao salvar', async () => {
    const { app, acionar, botao, dialogo, campo, digitar, botaoDoTopo } = await abrirEscolha();

    await acionar(botao('Gasto'));
    (await app.chamada(URL_DAS_CATEGORIAS)).flush(CATEGORIAS);
    await app.assentar();
    expect(textoDe(dialogo()!.querySelector('h2'))).toBe('Novo lançamento');
    expect(campo<HTMLSelectElement>('[name="tipo"]').value).toBe('GASTO');

    await digitar('[name="valor"]', '10,00');
    await digitar('[name="categoriaId"]', '1', 'change');
    await acionar(botao('Salvar'));
    (await app.chamada(URL_DOS_LANCAMENTOS)).flush({});
    await app.assentar();
    (await app.chamada(URL_DO_RESUMO)).flush({ ...RESUMO, saldo: 100 });
    await app.assentar();

    expect(dialogo()).toBeNull();
    expect(textoDe(app.elemento('section.dinheiro app-valor-em-dinheiro'))).toBe('R$ 100 ,00');
    expect(document.activeElement).toBe(botaoDoTopo());
  });

  it('fechar a escolha devolve o foco a quem a abriu', async () => {
    const { app, dialogo, botaoDoTopo } = await abrirEscolha();

    dialogo()!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await app.assentar();

    expect(dialogo()).toBeNull();
    expect(document.activeElement).toBe(botaoDoTopo());
    app.http.expectNone(URL_DAS_TAREFAS);
  });

  it('CA4: criada com o painel em erro, as tarefas são buscadas de novo', async () => {
    const { app, pedido, acionar, linhas } = await abrirHoje();
    pedido.flush(null, INDISPONIVEL);
    await app.assentar();
    await acionar(app.elemento('app-cabecalho-de-tela button')!);
    const botao = (inicio: string) =>
      [...app.tela.querySelectorAll<HTMLElement>('dialog button')].find((b) =>
        textoDe(b).startsWith(inicio),
      )!;
    await acionar(botao('Tarefa'));
    const titulo = app.elemento<HTMLElement>('dialog [name="titulo"]') as HTMLTextAreaElement;
    titulo.value = 'Comprar pão';
    titulo.dispatchEvent(new Event('input'));
    await acionar(botao('Salvar'));
    (await app.chamada(URL_DAS_TAREFAS)).flush(avulsa(9, 'Comprar pão'));
    await app.assentar();

    (await app.chamada(URL_DAS_TAREFAS)).flush(TAREFAS);
    await app.assentar();

    expect(linhas()).toHaveLength(5);
  });
});

const URL_DE_ESCRITA = '/api/agenda/eventos';

async function abrirNovoEvento() {
  const hoje = await abrirHojeComAgenda();
  await hoje.conectar([]);
  const { app, acionar } = hoje;
  const botaoDoTopo = app.elemento<HTMLButtonElement>('app-cabecalho-de-tela button')!;
  const dialogo = () => app.elemento('dialog');
  const botao = (inicio: string) =>
    [...dialogo()!.querySelectorAll('button')].find((b) => textoDe(b).startsWith(inicio))!;
  const campo = (nome: string) => dialogo()!.querySelector<HTMLInputElement>(`[name="${nome}"]`)!;
  const digitar = async (nome: string, valor: string) => {
    campo(nome).value = valor;
    campo(nome).dispatchEvent(new Event('input', { bubbles: true }));
    await app.assentar();
  };
  await acionar(botaoDoTopo);
  return { ...hoje, botaoDoTopo, dialogo, botao, campo, digitar };
}

describe('Hoje: Adicionar evento', () => {
  afterEach(() => sessionStorage.clear());

  it('PRUMO-38 CA3: com a agenda conectada, oferece Evento depois de Gasto e Tarefa', async () => {
    const { dialogo } = await abrirNovoEvento();

    expect([...dialogo()!.querySelectorAll('app-opcao-de-adicionar button')].map(textoDe)).toEqual([
      'Gasto Lançar um valor que saiu',
      'Tarefa Diária ou avulsa',
      'Evento Compromisso no Google Agenda',
    ]);
  });

  it('PRUMO-38 CA3: crio o evento sem sair de Hoje, e o painel é atualizado', async () => {
    const tela = await abrirNovoEvento();
    const { app, acionar, botao, campo, digitar } = tela;

    await acionar(botao('Evento'));
    expect(textoDe(tela.dialogo()!.querySelector('h2'))).toBe('Novo evento');
    expect(campo('dataInicial').value).toBe('2026-12-20');
    expect(campo('horaInicial').value).toBe('11:00');
    await digitar('titulo', 'Dentista');
    await acionar(botao('Salvar'));
    const pedido = await app.chamada(URL_DE_ESCRITA);
    expect(pedido.request.method).toBe('POST');
    expect(pedido.request.body).toMatchObject({
      titulo: 'Dentista',
      inicio: '2026-12-20T11:00',
      fim: '2026-12-20T12:00',
    });
    pedido.flush(DE_HOJE[0]);
    await app.assentar();
    (await app.chamada(URL_DE_HOJE)).flush({ eventos: [DE_HOJE[0]] });
    await app.assentar();

    expect(tela.dialogo()).toBeNull();
    expect(tela.titulos()).toEqual(['Dentista']);
    expect(textoDe(app.elemento('app-adicionar-de-hoje [aria-live]'))).toBe('Evento salvo');
    expect(document.activeElement).toBe(tela.botaoDoTopo);
    expect(app.router.url).toBe('/');
  });

  it('PRUMO-38 CA3: cancelar fecha sem gravar nem consultar de novo', async () => {
    const { app, acionar, botao, dialogo, botaoDoTopo } = await abrirNovoEvento();

    await acionar(botao('Evento'));
    await acionar(botao('Cancelar'));

    expect(dialogo()).toBeNull();
    app.http.expectNone(URL_DE_ESCRITA);
    app.http.expectNone(URL_DE_HOJE);
    expect(document.activeElement).toBe(botaoDoTopo);
    expect(textoDe(app.elemento('app-adicionar-de-hoje [aria-live]'))).toBe('');
  });

  it('PRUMO-38 CA3: sem confirmação do envio, fechar consulta o dia de novo', async () => {
    const { app, acionar, botao, digitar } = await abrirNovoEvento();
    await acionar(botao('Evento'));
    await digitar('titulo', 'Dentista');
    await acionar(botao('Salvar'));
    (await app.chamada(URL_DE_ESCRITA)).flush(null, { status: 0, statusText: '' });
    await app.assentar();

    await acionar(botao('Cancelar'));

    (await app.chamada(URL_DE_HOJE)).flush({ eventos: [] });
  });
});
