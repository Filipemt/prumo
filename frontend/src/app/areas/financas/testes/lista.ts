import { Provider } from '@angular/core';
import { RELOGIO } from '@nucleo/formato/relogio';
import type { Lancamento } from '../dados/resumo';
import { AGORA, CATEGORIAS, URL_DAS_CATEGORIAS, URL_DOS_LANCAMENTOS } from './formulario';
import { Aplicacao } from '../../../testes/montar';
import { RESUMO, URL_DO_RESUMO, gasto, lancamento } from '../dados/testes/resumo';
import { textoDe } from '../../../testes/texto';

export const DOIS_DIAS = [
  { ...gasto(5, 20, 'Corrida de exemplo', 'Transporte'), data: '2026-12-20' },
  { ...gasto(4, 18.9, 'Padaria'), data: '2026-12-20' },
  lancamento(3, 'INVESTIMENTO', 500, -500, 'Aplicação de exemplo', '2026-12-05'),
];

/** `quantos` gastos de dezembro, do mais recente para o mais antigo, como a API os ordena. */
export function muitos(quantos: number): Lancamento[] {
  return Array.from({ length: quantos }, (_, n) => ({
    ...gasto(quantos - n, 10, `Compra ${n + 1}`),
    data: `2026-12-${String(23 - Math.floor((n * 23) / quantos)).padStart(2, '0')}`,
  }));
}

/** A página `pagina` de `todos`, como o contrato v4 a devolve. */
export function paginaDe(todos: Lancamento[], pagina: number, tamanho: number) {
  return {
    itens: todos.slice(pagina * tamanho, (pagina + 1) * tamanho),
    pagina,
    tamanho,
    totalItens: todos.length,
    totalPaginas: Math.ceil(todos.length / tamanho),
  };
}

export const DEZEMBRO = '/financas/lancamentos?mes=2026-12';

/** A lista do mês aberta em `url`, com a primeira consulta ainda sem resposta. */
export async function abrirLista(url = DEZEMBRO, relogio = AGORA, dubles: Provider[] = []) {
  const app = new Aplicacao([{ provide: RELOGIO, useValue: () => relogio }, ...dubles]);
  app.abrir(url);
  await app.comSessao();
  const tela = () => app.elemento('app-lancamentos-do-mes')!;

  /** Os pedidos da listagem que saíram e ainda não foram recolhidos, por ordem de página. */
  async function pedidos() {
    for (let tentativa = 0; tentativa < 100; tentativa++) {
      const achados = app.http.match(
        (pedido) => pedido.method === 'GET' && pedido.url === URL_DOS_LANCAMENTOS,
      );
      if (achados.length) {
        return achados.sort(
          (a, b) => Number(a.request.params.get('pagina')) - Number(b.request.params.get('pagina')),
        );
      }
      await new Promise((resolver) => setTimeout(resolver, 5));
    }
    throw new Error('Nenhuma consulta à listagem');
  }
  /** Responde à consulta em curso com o que `todos` daria; devolve o que foi pedido. */
  async function responder(todos: Lancamento[]) {
    const saidos = await pedidos();
    for (const pedido of saidos) {
      const { params } = pedido.request;
      pedido.flush(paginaDe(todos, Number(params.get('pagina')), Number(params.get('tamanho'))));
    }
    await app.assentar();
    const mes = saidos[0].request.params.get('mes')!;
    // Lista vazia: a tela confirma com o resumo que o mês não é futuro.
    if (!todos.length) {
      await responderResumo(mes);
    }
    return saidos.map((pedido) => pedido.request.urlWithParams.split('?')[1]);
  }
  /** Responde ao resumo; sem `mes`, é a pergunta de qual é o mês atual. */
  async function responderResumo(mes?: string, mesAtual = '2026-12') {
    const pedido = await app.chamada(mes ? `${URL_DO_RESUMO}?mes=${mes}` : URL_DO_RESUMO);
    if (mes && mes > mesAtual) {
      pedido.flush(null, { status: 400, statusText: 'Bad Request' });
    } else {
      pedido.flush({ ...RESUMO, mes: mes ?? mesAtual, mesAtual });
    }
    await app.assentar();
  }
  async function falhar(status = 500) {
    for (const pedido of await pedidos()) {
      if (!pedido.cancelled) {
        pedido.flush(null, { status, statusText: 'Falha' });
      }
    }
    await app.assentar();
  }

  const textos = (seletor: string) =>
    [...tela().querySelectorAll(seletor)].map((no) => textoDe(no).replace(/\s+/g, ' '));
  const linhas = () => [...tela().querySelectorAll<HTMLElement>('li[appLinhaDeLancamento]')];
  const botao = (rotulo: string) =>
    [...tela().querySelectorAll('button')].find((b) => textoDe(b) === rotulo);
  async function acionar(elemento: HTMLElement) {
    elemento.focus();
    elemento.click();
    await app.assentar();
  }
  async function responderCategorias() {
    (await app.chamada(URL_DAS_CATEGORIAS)).flush(CATEGORIAS);
    await app.assentar();
  }

  return {
    app,
    tela,
    pedidos,
    responder,
    responderResumo,
    falhar,
    textos,
    linhas,
    botao,
    acionar,
    responderCategorias,
    dialogo: () => tela().querySelector('dialog'),
    titulo: () => textoDe(tela().querySelector('h1')),
    texto: () => textoDe(tela()).replace(/\s+/g, ' '),
  };
}
