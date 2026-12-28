import type { Ficha } from './ficha';

/** Os formatos da API do treino do dia. */
export interface ExercicioDoTreino {
  /** Identifica o exercício dentro do treino: o mesmo pode aparecer duas vezes. */
  posicao: number;
  exercicioId: number;
  nome: string;
  series: number;
  repeticoes: number;
  descansoSegundos: number;
  pesoDoCorpo: boolean;
  feito: boolean;
  carga: number | null;
  ultimaCarga: number | null;
}

export interface Treino {
  id: number;
  fichaId: number;
  fichaNome: string;
  dia: string;
  inicio: string;
  /** `null` é em andamento. */
  fim: string | null;
  duracaoSegundos: number | null;
  exercicios: ExercicioDoTreino[];
}

/** Uma ficha com a última carga de cada exercício, para antes de iniciar. */
export interface FichaDeHoje extends Ficha {
  exercicios: (Ficha['exercicios'][number] & { ultimaCarga: number | null })[];
}

export interface Hoje {
  dia: string;
  /** `null` é descanso. */
  ficha: FichaDeHoje | null;
  /** Os de hoje, do mais recente para o mais antigo. */
  treinos: Treino[];
}

export interface RegistroDeExercicio {
  feito: boolean;
  carga: number | null;
}
