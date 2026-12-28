import type { Dia, Ficha, Semana } from '../ficha';

export const URL_DAS_FICHAS = '/api/treino/fichas';
export const URL_DA_SEMANA = '/api/treino/semana';
export const URL_DOS_EXERCICIOS = '/api/treino/exercicios';

/** Dados fictícios. */
export const FICHAS: Ficha[] = [
  {
    id: 1,
    nome: 'Treino A',
    descricao: 'Peito e tríceps',
    exercicios: [
      exercicio(11, 'Supino reto', 4, 10, 90),
      exercicio(12, 'Crucifixo', 3, 12, 60),
      { ...exercicio(13, 'Mergulho no banco', 3, 12, 60), pesoDoCorpo: true },
    ],
  },
  { id: 2, nome: 'Treino B', descricao: null, exercicios: [exercicio(14, 'Remada', 3, 10, 60)] },
];

const DIAS: Dia[] = ['SEGUNDA', 'TERCA', 'QUARTA', 'QUINTA', 'SEXTA', 'SABADO', 'DOMINGO'];

/** Segunda e domingo com a ficha 1, quarta com a 2; o resto é descanso. */
export const SEMANA: Semana = semana({ SEGUNDA: 1, QUARTA: 2, DOMINGO: 1 });

export function semana(fichas: Partial<Record<Dia, number>>): Semana {
  return {
    dias: DIAS.map((dia) => {
      const id = fichas[dia];
      const nome = FICHAS.find((ficha) => ficha.id === id)?.nome;
      return { dia, ficha: id && nome ? { id, nome } : null };
    }),
  };
}

function exercicio(
  exercicioId: number,
  nome: string,
  series: number,
  repeticoes: number,
  descansoSegundos: number,
) {
  return { exercicioId, nome, series, repeticoes, descansoSegundos, pesoDoCorpo: false };
}
