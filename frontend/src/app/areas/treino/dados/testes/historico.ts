import { CargaDoTreino, ExercicioFeito, TreinoFeito } from '../historico';

export const URL_DOS_TREINOS = '/api/treino/historico';
export const urlDasCargas = (exercicioId: number) => `/api/treino/exercicios/${exercicioId}/cargas`;

export function feito(
  exercicioId: number,
  nome: string,
  carga: number | null,
  pesoDoCorpo = false,
): ExercicioFeito {
  return { posicao: exercicioId, exercicioId, nome, series: 4, repeticoes: 10, pesoDoCorpo, carga };
}

export function treino(
  id: number,
  dia: string,
  exercicios: ExercicioFeito[],
  duracaoSegundos: number | null = 3120,
  fichaNome = 'Treino A',
): TreinoFeito {
  return { id, fichaNome, dia, duracaoSegundos, exercicios };
}

/** O dia de hoje dos testes é domingo, 27 de dezembro de 2026. */
export const RECENTES: TreinoFeito[] = [
  treino(41, '2026-12-27', [feito(7, 'Supino reto', 82.5), feito(8, 'Flexão', null, true)]),
  treino(40, '2026-12-25', [feito(9, 'Agachamento', null)], null, 'Treino B'),
  treino(39, '2026-12-25', [], 2400, 'Treino C'),
];

export const ANTIGOS: TreinoFeito[] = [
  treino(12, '2026-12-21', [feito(7, 'Supino reto', 80)]),
  treino(3, '2025-12-31', [feito(7, 'Supino reto', 70)]),
];

export const CARGAS: CargaDoTreino[] = [
  { sessaoId: 41, dia: '2026-12-27', carga: 82.5 },
  { sessaoId: 12, dia: '2026-12-21', carga: null },
];
