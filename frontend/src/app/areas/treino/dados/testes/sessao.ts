import type { ExercicioDoTreino, FichaDeHoje, Hoje, Treino } from '../sessao-de-treino';
import { FICHAS } from './treino';

export const URL_DE_HOJE = '/api/treino/hoje';
export const URL_DAS_SESSOES = '/api/treino/sessoes';

/** Dados fictícios. */
export const FICHA_DE_HOJE: FichaDeHoje = {
  ...FICHAS[0],
  exercicios: FICHAS[0].exercicios.map((exercicio, i) => ({
    ...exercicio,
    ultimaCarga: i === 0 ? 80 : null,
  })),
};

export function exercicioDoTreino(
  posicao: number,
  mudanca: Partial<ExercicioDoTreino> = {},
): ExercicioDoTreino {
  return {
    posicao,
    exercicioId: 10 + posicao,
    nome: `Exercício ${posicao}`,
    series: 4,
    repeticoes: 10,
    descansoSegundos: 90,
    pesoDoCorpo: false,
    feito: false,
    carga: null,
    ultimaCarga: 80,
    ...mudanca,
  };
}

export function treino(mudanca: Partial<Treino> = {}): Treino {
  return {
    id: 5,
    fichaId: 1,
    fichaNome: 'Treino A',
    dia: '2026-12-27',
    inicio: '2026-12-28T02:00:00Z',
    fim: null,
    duracaoSegundos: null,
    exercicios: [exercicioDoTreino(1), exercicioDoTreino(2)],
    ...mudanca,
  };
}

export const CONCLUIDO = treino({ fim: '2026-12-28T02:20:00Z', duracaoSegundos: 1200 });

export function hoje(mudanca: Partial<Hoje> = {}): Hoje {
  return { dia: '2026-12-27', ficha: FICHA_DE_HOJE, treinos: [], ...mudanca };
}
