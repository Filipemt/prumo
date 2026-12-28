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
  somenteLeitura: boolean;
}
