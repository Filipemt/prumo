export type Repeticao = 'NAO_REPETE' | 'DIARIA' | 'SEMANAL' | 'MENSAL' | 'ANUAL' | 'PERSONALIZADA';

/** Quais ocorrências de um evento repetido a escrita alcança. */
export type Alcance = 'SOMENTE_ESTE' | 'ESTE_E_SEGUINTES' | 'TODOS';

/** Um evento como a API entrega. Cada ocorrência de um evento repetido vem como um item. */
export interface Evento {
  id: string;
  titulo: string;
  diaInteiro: boolean;
  /** Dia inteiro: `AAAA-MM-DD`; com horário: instante ISO com fuso. */
  inicio: string;
  /** No dia inteiro, é o último dia, inclusive. */
  fim: string;
  /** `colorId` do Google, de "1" a "11"; `null` é a cor padrão. */
  cor: string | null;
  local: string | null;
  descricao: string | null;
  linkMeet: string | null;
  repetido: boolean;
  repeticao: Repeticao;
  somenteLeitura: boolean;
}

/** O que se envia ao criar ou editar. Sem fuso: o horário é o de São Paulo. */
export interface PedidoDeEvento {
  titulo: string;
  diaInteiro: boolean;
  inicio: string;
  /** No dia inteiro, é o último dia, inclusive. */
  fim: string;
  cor: string | null;
  local: string | null;
  descricao: string | null;
  /** `null` na edição mantém a regra que o evento já tem. */
  repeticao: Exclude<Repeticao, 'PERSONALIZADA'> | null;
}
