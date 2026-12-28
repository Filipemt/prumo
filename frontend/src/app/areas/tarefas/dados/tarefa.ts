/** Tipos do contrato de Tarefas (PRUMO-21). */
export type TipoDeTarefa = 'DIARIA' | 'AVULSA';

export interface Tarefa {
  id: number;
  tipo: TipoDeTarefa;
  titulo: string;
  /** `AAAA-MM-DD`. Sempre `null` na diária. */
  prazo: string | null;
  /** No dia de hoje, que é o do servidor. */
  concluida: boolean;
}

export interface TarefasDoDia {
  /** O "hoje" do servidor, que vai na conclusão. */
  dia: string;
  diarias: Tarefa[];
  avulsas: Tarefa[];
}

export interface PedidoDeTarefa {
  tipo: TipoDeTarefa;
  titulo: string;
  prazo: string | null;
}

/** A edição substitui título e prazo: sem prazo, o que havia é removido. O tipo não muda. */
export type PedidoDeEdicao = Omit<PedidoDeTarefa, 'tipo'>;

/** O limite do título na API. */
export const TAMANHO_DO_TITULO = 200;
