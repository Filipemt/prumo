/** Os formatos da API de fichas, exercícios e semana. */
export interface Exercicio {
  nome: string;
  series: number;
  repeticoes: number;
  descansoSegundos: number;
  pesoDoCorpo: boolean;
}

export interface Ficha {
  id: number;
  nome: string;
  descricao: string | null;
  exercicios: (Exercicio & { exercicioId: number })[];
}

export interface PedidoDeFicha {
  nome: string;
  descricao: string | null;
  exercicios: Exercicio[];
}

export type Dia = 'SEGUNDA' | 'TERCA' | 'QUARTA' | 'QUINTA' | 'SEXTA' | 'SABADO' | 'DOMINGO';

export interface DiaDaSemana {
  dia: Dia;
  /** `null` é descanso. */
  ficha: { id: number; nome: string } | null;
}

/** Sempre os sete dias, de segunda a domingo. */
export interface Semana {
  dias: DiaDaSemana[];
}
