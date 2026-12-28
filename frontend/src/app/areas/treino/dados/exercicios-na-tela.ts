import { textoDaCarga } from './carga';
import { Marcacao } from './gravacao-de-exercicios';
import { ExercicioDoTreino, Treino } from './sessao-de-treino';

export interface ExercicioNaTela extends Omit<ExercicioDoTreino, 'carga'> {
  /** O texto do campo. */
  carga: string;
  /** A carga que a API tem, para comparar com a última vez. */
  cargaGravada: number | null;
  situacao: 'salvando' | 'falhou' | 'invalida' | null;
  erro?: string;
}

function situacaoDe(pendente: Marcacao | undefined): ExercicioNaTela['situacao'] {
  if (pendente && pendente.situacao !== 'parada') {
    return pendente.situacao;
  }
  return pendente?.naoSalvou ? 'falhou' : null;
}

/** Os do treino, com o que ainda não foi salvo por cima do que a API tem. */
export function exerciciosNaTela(
  treino: Treino | null,
  pendentes: ReadonlyMap<string, Marcacao>,
): ExercicioNaTela[] {
  return (treino?.exercicios ?? []).map((exercicio) => {
    const pendente = pendentes.get(`${treino!.id}/${exercicio.posicao}`);
    return {
      ...exercicio,
      feito: pendente ? pendente.feito : exercicio.feito,
      carga: pendente ? pendente.carga : textoDaCarga(exercicio.carga),
      cargaGravada: exercicio.carga,
      situacao: situacaoDe(pendente),
      erro: pendente?.erro,
    };
  });
}
