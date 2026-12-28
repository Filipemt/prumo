import { DiaDoHistorico, PaginaDoHistorico, TarefaConcluida } from '../historico';

export const URL_DO_HISTORICO = '/api/tarefas/historico';

export function feita(id: number, titulo: string): TarefaConcluida {
  return { id, tipo: 'DIARIA', titulo };
}

export function avulsaFeita(id: number, titulo: string): TarefaConcluida {
  return { id, tipo: 'AVULSA', titulo };
}

export function pagina(dias: DiaDoHistorico[], proximo: string | null = null): PaginaDoHistorico {
  return { dias, proximo };
}

/** O dia de hoje dos testes é `DIA` (domingo, 27 de dezembro de 2026). */
export const RECENTES: DiaDoHistorico[] = [
  { dia: '2026-12-27', tarefas: [feita(1, 'Beber água'), feita(2, 'Alongar')] },
  { dia: '2026-12-26', tarefas: [feita(1, 'Beber água'), avulsaFeita(4, 'Lavar o carro')] },
  { dia: '2026-12-25', tarefas: [avulsaFeita(5, 'Enviar o relatório')] },
];

export const ANTIGOS: DiaDoHistorico[] = [
  { dia: '2026-12-21', tarefas: [feita(1, 'Beber água')] },
  { dia: '2025-12-31', tarefas: [avulsaFeita(6, 'Arquivar as notas')] },
];
