import { diaEMes } from '@nucleo/formato/datas';
import { tituloDoDia } from '@nucleo/formato/titulo-do-dia';
import { textoDaCarga } from './carga';
import type { CargaDoTreino, ExercicioFeito, TreinoFeito } from './historico';
import { duracaoPorExtenso } from './tempo';

/** "Hoje, 20 de dezembro · 48 min"; sem duração, só o dia. */
export function diaEDuracao({ dia, duracaoSegundos }: TreinoFeito, hoje: string): string {
  const titulo = tituloDoDia(dia, hoje);
  return duracaoSegundos === null ? titulo : `${titulo} · ${duracaoPorExtenso(duracaoSegundos)}`;
}

export function cargaDoExercicio({ carga, pesoDoCorpo }: ExercicioFeito): string {
  if (carga !== null) {
    return `${textoDaCarga(carga)} kg`;
  }
  return pesoDoCorpo ? 'Peso do corpo' : 'Sem carga';
}

/** A linha da evolução: "20 dez 2026" e a carga daquele treino. */
export function linhaDaCarga({ sessaoId, dia, carga }: CargaDoTreino) {
  return {
    sessaoId,
    data: `${diaEMes(dia)} ${dia.slice(0, 4)}`,
    carga: carga === null ? 'Sem carga' : `${textoDaCarga(carga)} kg`,
  };
}
