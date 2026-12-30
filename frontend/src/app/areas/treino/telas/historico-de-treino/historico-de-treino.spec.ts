import {
  ANTIGOS,
  CARGAS,
  RECENTES,
  URL_DOS_TREINOS,
  urlDasCargas,
} from '../../dados/testes/historico';
import { FUSO } from '@nucleo/formato/fuso';
import { abrirTreino } from '../../testes/tela';
import { abrirTreinoDoDia } from '../../testes/treino-do-dia';

const VAZIO = 'Nenhum treino ainda';
const pagina = (treinos: object[], proximo: number | null = null) => ({ treinos, proximo });
const cargas = (nome: string, itens: object[], proximo: number | null = null) => ({
  exercicioId: 7,
  nome,
  cargas: itens,
  proximo,
});

describe('Histórico de treino', () => {
  let tela: Awaited<ReturnType<typeof abrirTreino>>;

  const paineis = () => [...tela.app.tela.querySelectorAll('app-painel-do-treino-feito section')];
  const textos = (no: Element, seletor: string) =>
    [...no.querySelectorAll(seletor)].map((e) => e.textContent!.replace(/\s+/g, ' ').trim());
  const linha = (nome: string) =>
    [...tela.app.tela.querySelectorAll<HTMLButtonElement>('li button')].find((b) =>
      b.textContent!.includes(nome),
    )!;
  const folha = () => tela.app.tela.querySelector('app-folha-de-cargas');
  const linhasDaFolha = () =>
    [...folha()!.querySelectorAll('li')].map((li) => textos(li, ':scope > span').join(' '));

  async function abrir() {
    tela = await abrirTreino('/treino/historico');
  }
  async function comPagina(corpo: object = pagina(RECENTES)) {
    await abrir();
    await tela.responder(URL_DOS_TREINOS, corpo);
  }

  it('o rótulo "Hoje" é o do dia do fuso do aparelho', async () => {
    // Domingo 23h30 em São Paulo, já segunda em Tóquio: o treino de domingo não é "de hoje".
    tela = await abrirTreino('/treino/historico', [
      { provide: FUSO, useValue: () => 'Asia/Tokyo' },
    ]);
    await tela.responder(URL_DOS_TREINOS, pagina(RECENTES));

    expect(paineis().flatMap((p) => textos(p, '.quando'))[0]).toBe(
      'Domingo, 27 de dezembro · 52 min',
    );
  });

  it('CA1: mostra os treinos na ordem da API, com dia, ficha, duração e exercícios feitos', async () => {
    await comPagina();

    expect(paineis().flatMap((p) => textos(p, 'h2'))).toEqual(['Treino A', 'Treino B', 'Treino C']);
    expect(paineis().flatMap((p) => textos(p, '.quando'))).toEqual([
      'Hoje, 27 de dezembro · 52 min',
      'Sexta, 25 de dezembro',
      'Sexta, 25 de dezembro · 40 min',
    ]);
    expect(textos(paineis()[0], '.rotulo-da-linha')).toEqual(['Supino reto', 'Flexão']);
    expect(textos(paineis()[0], '.valor')).toEqual(['82,5 kg ›', 'Peso do corpo ›']);
    expect(textos(paineis()[1], '.valor')).toEqual(['Sem carga ›']);
    expect(paineis()[2].textContent).toContain('Nenhum exercício marcado.');
    expect(tela.texto()).not.toContain('Ver treinos anteriores');
  });

  it('CA1: da tela Treino, "Histórico" abre o histórico, e o "voltar" retorna', async () => {
    const doDia = await abrirTreinoDoDia();
    await doDia.carregar();
    tela = doDia;

    tela.um('a[href="/treino/historico"]').click();
    await tela.app.assentar();
    expect(tela.app.router.url).toBe('/treino/historico');
    await tela.responder(URL_DOS_TREINOS, pagina([]));

    expect(tela.um('a[aria-label="Voltar a Treino"]').getAttribute('href')).toBe('/treino');
  });

  it('CA2: tocar num exercício mostra as cargas dele por data, com o nome do cadastro', async () => {
    await comPagina();
    await tela.acionar(linha('Supino reto'));
    expect(folha()!.querySelector('app-esqueleto')).not.toBeNull();

    await tela.responder(urlDasCargas(7), cargas('Supino reto com barra', CARGAS));

    expect(textos(folha()!, 'h2')).toEqual(['Supino reto com barra']);
    expect(folha()!.textContent).toContain('Carga por data');
    expect(linhasDaFolha()).toEqual(['27 dez 2026 82,5 kg', '21 dez 2026 Sem carga']);
  });

  it('CA2: fechar a folha devolve o foco à linha tocada', async () => {
    await comPagina();
    const origem = linha('Supino reto');
    await tela.acionar(origem);
    await tela.responder(urlDasCargas(7), cargas('Supino reto', CARGAS));

    await tela.acionar(tela.botao('Fechar'));

    expect(folha()).toBeNull();
    expect(document.activeElement).toBe(origem);
  });

  it('CA2: a resposta de um exercício não entra na folha de outro, e o pedido não se perde', async () => {
    await comPagina();
    await tela.acionar(linha('Supino reto'));
    const doSupino = await tela.app.chamada(urlDasCargas(7));
    await tela.acionar(tela.botao('Fechar'));
    await tela.acionar(linha('Agachamento'));
    await tela.responder(urlDasCargas(9), cargas('Agachamento', [CARGAS[1]]));

    expect(doSupino.cancelled).toBe(false);
    doSupino.flush(cargas('Supino reto', [CARGAS[0]]));
    await tela.app.assentar();

    expect(textos(folha()!, 'h2')).toEqual(['Agachamento']);
    expect(linhasDaFolha()).toEqual(['21 dez 2026 Sem carga']);
    await tela.acionar(tela.botao('Fechar'));
    await tela.acionar(linha('Supino reto'));
    expect(linhasDaFolha()).toEqual(['27 dez 2026 82,5 kg']);
    expect(tela.app.http.match(urlDasCargas(7))).toHaveLength(0);
  });

  it('CA2: reabrir com o pedido ainda em curso não pede de novo', async () => {
    await comPagina();
    await tela.acionar(linha('Supino reto'));
    await tela.acionar(tela.botao('Fechar'));
    await tela.acionar(linha('Supino reto'));

    expect(tela.app.http.match(urlDasCargas(7))).toHaveLength(1);
  });

  it('CA3: percorre as páginas pelo cursor e chega a todos, sem repetição nem falta', async () => {
    await comPagina(pagina(RECENTES, 39));

    await tela.acionar(tela.botao('Ver treinos anteriores'));
    await tela.acionar(tela.botao('Carregando…'));
    const [pedido, ...repetidos] = tela.app.http.match(`${URL_DOS_TREINOS}?antes=39`);
    expect(repetidos).toHaveLength(0);
    pedido.flush(pagina(ANTIGOS.slice(0, 1), 12));
    await tela.app.assentar();
    await tela.acionar(tela.botao('Ver treinos anteriores'));
    await tela.responder(`${URL_DOS_TREINOS}?antes=12`, pagina(ANTIGOS.slice(1)));

    expect(paineis()).toHaveLength(5);
    expect(paineis().map((p) => p.querySelector('h2')!.id)).toEqual(
      [41, 40, 39, 12, 3].map((id) => `treino-${id}`),
    );
    expect(tela.texto()).toContain('Quarta, 31 de dezembro de 2025');
    expect(tela.botao('Ver treinos anteriores')).toBeUndefined();
    expect(document.activeElement).toBe(paineis()[4]);
  });

  it('CA3: se a próxima página falhar, mantém os treinos e tenta o mesmo trecho', async () => {
    await comPagina(pagina(RECENTES, 39));
    await tela.acionar(tela.botao('Ver treinos anteriores'));
    await tela.falhar(`${URL_DOS_TREINOS}?antes=39`);

    expect(paineis()).toHaveLength(3);
    expect(tela.texto()).toContain('Não foi possível carregar os treinos anteriores.');
    await tela.acionar(tela.botao('Tentar de novo'));
    await tela.responder(`${URL_DOS_TREINOS}?antes=39`, pagina(ANTIGOS));
    expect(paineis()).toHaveLength(5);
  });

  it('CA3: as cargas também passam de uma página', async () => {
    await comPagina();
    await tela.acionar(linha('Supino reto'));
    await tela.responder(urlDasCargas(7), cargas('Supino reto', [CARGAS[0]], 41));

    await tela.acionar(tela.botao('Ver cargas anteriores'));
    await tela.falhar(`${urlDasCargas(7)}?antes=41`);
    expect(linhasDaFolha()).toHaveLength(1);
    await tela.acionar(tela.botao('Tentar de novo'));
    await tela.responder(`${urlDasCargas(7)}?antes=41`, cargas('Supino reto', [CARGAS[1]]));

    expect(linhasDaFolha()).toEqual(['27 dez 2026 82,5 kg', '21 dez 2026 Sem carga']);
    expect(tela.botao('Ver cargas anteriores')).toBeUndefined();
    expect(document.activeElement).toBe(folha()!.querySelectorAll('li')[1]);
  });

  it('CA4: carregando, não diz que o histórico está vazio', async () => {
    await abrir();

    expect(tela.app.elemento('app-carregando-historico-de-treino')).not.toBeNull();
    expect(tela.texto()).not.toContain(VAZIO);
  });

  it('CA4: sem treinos, mostra o vazio', async () => {
    await comPagina(pagina([]));

    expect(tela.texto()).toContain(VAZIO);
    expect(tela.app.elemento('app-carregando-historico-de-treino')).toBeNull();
  });

  it('CA4: na falha, mostra o erro, sem vazio, e "Tentar de novo" carrega', async () => {
    await abrir();
    await tela.falhar(URL_DOS_TREINOS);

    expect(tela.um('[role="alert"]').textContent).toContain(
      'Não foi possível carregar o histórico',
    );
    expect(tela.texto()).not.toContain(VAZIO);
    await tela.acionar(tela.botao('Tentar de novo'));
    expect(tela.app.elemento('app-carregando-historico-de-treino')).not.toBeNull();
    await tela.responder(URL_DOS_TREINOS, pagina(RECENTES));
    expect(paineis()).toHaveLength(3);
  });

  it('CA4: nas cargas, carregando e erro não dizem que não há carga', async () => {
    await comPagina();
    await tela.acionar(linha('Supino reto'));
    expect(folha()!.textContent).not.toContain('Nenhuma carga');
    await tela.falhar(urlDasCargas(7));

    expect(folha()!.textContent).toContain('Não foi possível carregar as cargas');
    expect(folha()!.textContent).not.toContain('Nenhuma carga');
    await tela.acionar(tela.botao('Tentar de novo'));
    expect(document.activeElement).toBe(tela.botao('Fechar'));
    await tela.responder(urlDasCargas(7), cargas('Supino reto', []));
    expect(folha()!.textContent).toContain('Nenhuma carga registrada.');
  });
});
