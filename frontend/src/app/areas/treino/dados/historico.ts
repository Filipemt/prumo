export interface ExercicioFeito {
  posicao: number;
  exercicioId: number;
  nome: string;
  series: number;
  repeticoes: number;
  pesoDoCorpo: boolean;
  carga: number | null;
}

export interface TreinoFeito {
  id: number;
  fichaNome: string;
  dia: string;
  /** `null` no treino que não foi concluído. */
  duracaoSegundos: number | null;
  exercicios: ExercicioFeito[];
}

export interface CargaDoTreino {
  sessaoId: number;
  dia: string;
  carga: number | null;
}

/** Uma resposta paginada da API. `proximo` é um cursor opaco; `null` é o fim. */
export interface Pagina<T> {
  itens: T[];
  proximo: number | null;
  /** Na evolução, o nome do exercício no cadastro. */
  nome?: string;
}
