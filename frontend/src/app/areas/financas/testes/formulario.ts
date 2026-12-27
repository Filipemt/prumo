import { RELOGIO } from '@nucleo/formato/relogio';
import type { Categoria, Lancamento } from '../dados/resumo';
import { abrirFinancas } from './financas';
import { RESUMO } from '../dados/testes/resumo';
import { textoDe } from '../../../testes/texto';

export const URL_DOS_LANCAMENTOS = '/api/financas/lancamentos';
export const URL_DAS_CATEGORIAS = '/api/financas/categorias';

/** 23/12/2026 às 22h30 em São Paulo, já dia 24 em UTC. */
export const AGORA = new Date('2026-12-24T01:30:00Z');
export const HOJE = '2026-12-23';

export const CATEGORIAS: Categoria[] = [
  { id: 1, nome: 'Mercado' },
  { id: 2, nome: 'Transporte' },
  { id: 8, nome: 'Outros' },
];

interface Abertura {
  telaLarga?: boolean;
  url?: string;
  ultimos?: Lancamento[];
}

/** Finanças carregada, com o relógio parado em `AGORA`. */
export async function abrirComLancamentos({
  telaLarga = true,
  url = '/financas',
  ultimos = RESUMO.ultimosLancamentos,
}: Abertura = {}) {
  const financas = await abrirFinancas(url, telaLarga, [
    { provide: RELOGIO, useValue: () => AGORA },
  ]);
  await financas.responder({ ...RESUMO, ultimosLancamentos: ultimos });
  const { app, tela } = financas;

  const dialogo = () => tela().querySelector('dialog');
  const campo = <T extends HTMLElement = HTMLInputElement>(nome: string) =>
    dialogo()!.querySelector<T & { value: string }>(`[name="${nome}"]`)!;
  const botaoDe = (rotulo: string) =>
    [...dialogo()!.querySelectorAll('button')].find((botao) => textoDe(botao) === rotulo)!;

  async function acionar(elemento: HTMLElement): Promise<void> {
    elemento.focus();
    elemento.click();
    await app.assentar();
  }
  async function responderCategorias(): Promise<void> {
    (await app.chamada(URL_DAS_CATEGORIAS)).flush(CATEGORIAS);
    await app.assentar();
  }
  /** Abre pelo "Lançar" do cabeçalho e entrega as categorias. */
  async function lancar(): Promise<void> {
    await acionar(tela().querySelector<HTMLElement>('.lancar-no-cabecalho')!);
    await responderCategorias();
  }
  /** Abre tocando na linha de índice `indice` de "Últimos lançamentos". */
  async function editar(indice = 0): Promise<void> {
    await acionar(tela().querySelectorAll<HTMLElement>('li[appLinhaDeLancamento] button')[indice]);
    await responderCategorias();
  }
  async function preencher(valores: Record<string, string>): Promise<void> {
    for (const [nome, valor] of Object.entries(valores)) {
      const controle = campo(nome);
      controle.value = valor;
      controle.dispatchEvent(new Event(controle.tagName === 'SELECT' ? 'change' : 'input'));
      await app.assentar();
    }
  }
  const salvar = () => acionar(dialogo()!.querySelector<HTMLElement>('button[type="submit"]')!);
  const erroDe = (nome: string) => {
    const controle = campo(nome);
    const ids = controle.getAttribute('aria-describedby');
    return ids ? textoDe(dialogo()!.querySelector(`#${ids}`)) : '';
  };
  const escritas = () => app.http.match((pedido) => pedido.url.startsWith(URL_DOS_LANCAMENTOS));
  const alerta = () => textoDe(tela().querySelector('app-alerta'));

  return {
    ...financas,
    dialogo,
    campo,
    botaoDe,
    acionar,
    lancar,
    editar,
    responderCategorias,
    preencher,
    salvar,
    erroDe,
    escritas,
    alerta,
  };
}
