import { formatador } from './formatador';

/** "segunda-feira, 28 de dezembro", no dia que `fuso` vê em `instante`. */
export function dataPorExtenso(instante: Date, fuso: string): string {
  return formatador('pt-BR', {
    timeZone: fuso,
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(instante);
}
