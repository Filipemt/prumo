import { formatador } from '@nucleo/formato/formatador';

const doisDigitos = (n: number) => String(n).padStart(2, '0');

/** A hora no `fuso`: "10:12". */
export const horaDe = (instante: string, fuso: string) =>
  formatador('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone: fuso }).format(
    new Date(instante),
  );

/** O cronômetro: "00:24:37". Um relógio do aparelho atrasado não gera tempo negativo. */
export function tempoDecorrido(inicio: string, agora: Date): string {
  const total = Math.max(0, Math.floor((agora.getTime() - Date.parse(inicio)) / 1000));
  const partes = [Math.floor(total / 3600), Math.floor(total / 60) % 60, total % 60];
  return partes.map(doisDigitos).join(':');
}

/** "48 min", ou "1 h 05 min" a partir de uma hora. */
export function duracaoPorExtenso(segundos: number): string {
  const minutos = Math.floor(segundos / 60);
  return minutos < 60
    ? `${minutos} min`
    : `${Math.floor(minutos / 60)} h ${doisDigitos(minutos % 60)} min`;
}
