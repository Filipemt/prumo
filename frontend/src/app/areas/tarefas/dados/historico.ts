/** Tipos do contrato do histórico de tarefas (PRUMO-22). */
import type { TipoDeTarefa } from './tarefa';

export interface TarefaConcluida {
  /** O id da tarefa: repete entre dias, na diária. */
  id: number;
  tipo: TipoDeTarefa;
  /** O título daquele dia. */
  titulo: string;
}

export interface DiaDoHistorico {
  /** `AAAA-MM-DD`, o dia da conclusão, no fuso de quem a marcou. */
  dia: string;
  tarefas: TarefaConcluida[];
}

export interface PaginaDoHistorico {
  /** Do mais recente para o mais antigo. Um dia nunca vem partido entre páginas. */
  dias: DiaDoHistorico[];
  /** Vai como `antes` na próxima chamada; `null` quando acabou. */
  proximo: string | null;
}
