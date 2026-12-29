import { URL_DA_SITUACAO, URL_DOS_EVENTOS, evento } from '@areas/agenda/dados/testes/eventos';
import type { SituacaoDaAgenda } from '@areas/agenda/dados/conexao';
import type { Evento } from '@areas/agenda/dados/evento';
import { URL_DO_RESUMO, RESUMO } from '@areas/financas/dados/testes/resumo';
import { TAREFAS, URL_DAS_TAREFAS } from '@areas/tarefas/dados/testes/tarefas';
import type { TarefasDoDia } from '@areas/tarefas/dados/tarefa';
import { RELOGIO } from '@nucleo/formato/relogio';
import { Aplicacao } from '@testes/montar';
import { textoDe } from '@testes/texto';

export const URL_DE_HOJE = `${URL_DOS_EVENTOS}?inicio=2026-12-20&fim=2026-12-20`;

/** Eventos fictícios do domingo, 20/12/2026, fora de ordem. */
export const DE_HOJE: Evento[] = [
  evento({
    id: 'dentista',
    titulo: 'Dentista',
    inicio: '2026-12-20T15:00:00-03:00',
    fim: '2026-12-20T16:00:00-03:00',
    local: 'Clínica fictícia',
  }),
  evento({
    id: 'feira',
    titulo: 'Feira do bairro',
    diaInteiro: true,
    inicio: '2026-12-20',
    fim: '2026-12-20',
  }),
];

/** Hoje no domingo, às 10:40 de São Paulo, com Tarefas e Dinheiro respondidos. */
export async function abrirHojeComAgenda(tarefas: TarefasDoDia = TAREFAS) {
  const app = new Aplicacao([
    { provide: RELOGIO, useValue: () => new Date('2026-12-20T13:40:00Z') },
  ]);
  app.abrir('/');
  await app.comSessao();
  (await app.chamada(URL_DAS_TAREFAS)).flush(tarefas);
  (await app.chamada(URL_DO_RESUMO)).flush(RESUMO);
  const situacaoPedida = await app.chamada(URL_DA_SITUACAO);
  await app.assentar();
  // O treino não é deste caso: sai da fila, sem resposta, e o painel dele fica carregando.
  app.http.match((pedido) => pedido.url.startsWith('/api/treino/'));

  const painel = () => app.elemento('section.agenda')!;
  const titulos = () => [...painel().querySelectorAll('app-evento .titulo')].map(textoDe);
  const situar = async (situacao: SituacaoDaAgenda) => {
    situacaoPedida.flush({ situacao });
    await app.assentar();
  };
  const responder = async (eventos: Evento[] = DE_HOJE) => {
    (await app.chamada(URL_DE_HOJE)).flush({ eventos });
    await app.assentar();
  };
  const conectar = async (eventos: Evento[] = DE_HOJE) => {
    await situar('CONECTADA');
    await responder(eventos);
  };
  const acionar = async (elemento: HTMLElement) => {
    elemento.focus();
    elemento.click();
    await app.assentar();
  };
  return { app, situacaoPedida, painel, titulos, situar, responder, conectar, acionar };
}
