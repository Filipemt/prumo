import { diaDaSemana, diaPorExtenso } from '@nucleo/formato/datas';

/** "Hoje, 20 de dezembro" ou "Sábado, 19 de dezembro"; de outro ano, com o ano. */
export function tituloDoDia(dia: string, hoje: string): string {
  const nome = dia === hoje ? 'Hoje' : diaDaSemana(dia);
  const ano = dia.slice(0, 4) === hoje.slice(0, 4) ? '' : ` de ${dia.slice(0, 4)}`;
  return `${nome}, ${diaPorExtenso(dia)}${ano}`;
}
