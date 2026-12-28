import { Tarefa, TarefasDoDia } from '../tarefa';

export const URL_DAS_TAREFAS = '/api/tarefas';
export const DIA = '2026-12-27';

export function diaria(id: number, titulo: string, concluida = false): Tarefa {
  return { id, tipo: 'DIARIA', titulo, prazo: null, concluida };
}

export function avulsa(id: number, titulo: string, prazo: string | null = null): Tarefa {
  return { id, tipo: 'AVULSA', titulo, prazo, concluida: false };
}

export const TAREFAS: TarefasDoDia = {
  dia: DIA,
  diarias: [diaria(1, 'Beber água', true), diaria(2, 'Alongar'), diaria(3, 'Ler 10 páginas')],
  avulsas: [avulsa(4, 'Pagar o aluguel', '2026-12-29'), avulsa(5, 'Comprar lâmpada')],
};
