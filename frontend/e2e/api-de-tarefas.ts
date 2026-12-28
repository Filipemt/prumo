import { Page, Route } from '@playwright/test';
import { TAREFAS } from '../src/app/areas/tarefas/dados/testes/tarefas';
import type { Tarefa, TarefasDoDia } from '../src/app/areas/tarefas/dados/tarefa';
import { simularSessao } from './sessao-simulada';

export const CELULAR = { width: 390, height: 844 };
export const COMPUTADOR = { width: 1360, height: 900 };

interface Opcoes {
  tela?: { width: number; height: number };
  tarefas?: TarefasDoDia;
  /** Antes da resposta de cada pedido; devolve `true` se já respondeu (ou vai segurar). */
  antes?: (rota: Route) => boolean;
}

/** A tela Tarefas aberta, com uma API que guarda o que é gravado. */
export async function abrirTarefas(page: Page, opcoes: Opcoes = {}) {
  const { tela = CELULAR, tarefas = TAREFAS, antes } = opcoes;
  const estado = structuredClone(tarefas);
  let proximo = 100;
  const secao = (tipo: Tarefa['tipo']) => (tipo === 'DIARIA' ? estado.diarias : estado.avulsas);
  const achar = (id: number) => [...estado.diarias, ...estado.avulsas].find((t) => t.id === id)!;

  await page.setViewportSize(tela);
  await simularSessao(page, true);
  await page.route('**/api/tarefas**', (rota) => {
    if (antes?.(rota)) {
      return;
    }
    const pedido = rota.request();
    const metodo = pedido.method();
    const [id, sub] = new URL(pedido.url()).pathname.split('/').slice(3);
    if (metodo === 'GET') {
      return rota.fulfill({ json: estado });
    }
    if (metodo === 'POST') {
      const nova = { ...pedido.postDataJSON(), id: ++proximo, concluida: false } as Tarefa;
      secao(nova.tipo).push(nova);
      return rota.fulfill({ status: 201, json: nova });
    }
    if (id === 'ordem') {
      const { tipo, ids } = pedido.postDataJSON() as { tipo: Tarefa['tipo']; ids: number[] };
      secao(tipo).sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
      return rota.fulfill({ json: estado });
    }
    const tarefa = achar(Number(id));
    if (sub === 'conclusoes') {
      tarefa.concluida = metodo === 'PUT';
    } else if (metodo === 'PUT') {
      Object.assign(tarefa, pedido.postDataJSON());
    } else {
      estado.diarias = estado.diarias.filter((t) => t !== tarefa);
      estado.avulsas = estado.avulsas.filter((t) => t !== tarefa);
      return rota.fulfill({ status: 204 });
    }
    return rota.fulfill({ json: tarefa });
  });
  await page.goto('/tarefas');
  return estado;
}
