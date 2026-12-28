import { URL_DA_SITUACAO } from '@areas/agenda/dados/testes/eventos';
import { URL_DO_RESUMO, RESUMO } from '@areas/financas/dados/testes/resumo';
import type { TarefasDoDia } from '@areas/tarefas/dados/tarefa';
import { TAREFAS, URL_DAS_TAREFAS } from '@areas/tarefas/dados/testes/tarefas';
import { Aplicacao } from '@testes/montar';
import { textoDe } from '@testes/texto';

export const INDISPONIVEL = { status: 500, statusText: 'Internal Server Error' };

/** Hoje aberta, com as tarefas em curso, o resumo respondido e a agenda não conectada. */
export async function abrirHoje() {
  const app = new Aplicacao();
  app.abrir('/');
  await app.comSessao();
  (await app.chamada(URL_DO_RESUMO)).flush(RESUMO);
  const pedido = await app.chamada(URL_DAS_TAREFAS);
  (await app.chamada(URL_DA_SITUACAO)).flush({ situacao: 'DESCONECTADA' });
  await app.assentar();
  // O treino não é deste caso: sai da fila, sem resposta, e o painel dele fica carregando.
  app.http.match((pedido) => pedido.url.startsWith('/api/treino/'));

  const painel = () => app.elemento('section.tarefas')!;
  const progresso = () => app.elemento('app-barra-de-progresso');
  const linhas = () => [...painel().querySelectorAll<HTMLElement>('li[appLinhaDeTarefa]')];
  const caixa = (titulo: string) =>
    linhas()
      .find((linha) => textoDe(linha).includes(titulo))!
      .querySelector('input')!;
  const acionar = async (elemento: HTMLElement) => {
    elemento.focus();
    elemento.click();
    await app.assentar();
  };
  const responder = async (tarefas: TarefasDoDia = TAREFAS) => {
    pedido.flush(tarefas);
    await app.assentar();
  };
  return { app, pedido, painel, progresso, linhas, caixa, acionar, responder };
}
