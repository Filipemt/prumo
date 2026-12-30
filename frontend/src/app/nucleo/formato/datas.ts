import { formatador } from './formatador';

/** Formatação de mês e data. Trabalha com o texto da API, sem o fuso do aparelho. */
const NOME_DO_MES = new Intl.DateTimeFormat('pt-BR', { month: 'long', timeZone: 'UTC' });
const MES_CURTO = new Intl.DateTimeFormat('pt-BR', { month: 'short', timeZone: 'UTC' });
const DIA_DA_SEMANA = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', timeZone: 'UTC' });
const MES_VALIDO = /^\d{4}-(0[1-9]|1[0-2])$/;

/** O dia de `instante` no fuso dado, como `AAAA-MM-DD` (o `en-CA` escreve a data assim). */
export function hojeNoFuso(instante: Date, fuso: string): string {
  return formatador('en-CA', { timeZone: fuso }).format(instante);
}

const primeiroDia = (mes: string) => new Date(`${mes}-01T00:00:00Z`);

export function ehMes(texto: unknown): texto is string {
  return typeof texto === 'string' && MES_VALIDO.test(texto);
}

/** `AAAA-MM` vira o nome do mês. */
export function nomeDoMes(mes: string): string {
  return NOME_DO_MES.format(primeiroDia(mes));
}

/** `2026-12` vira "Dezembro 2026". */
export function tituloDoMes(mes: string): string {
  const nome = nomeDoMes(mes);
  return `${nome.charAt(0).toUpperCase()}${nome.slice(1)} ${mes.slice(0, 4)}`;
}

/** `AAAA-MM` vira o nome curto do mês, sem ponto: "dez". */
export function mesCurto(mes: string): string {
  return MES_CURTO.format(primeiroDia(mes)).replace('.', '');
}

/** `2026-12-05` vira "05 dez". */
export function diaEMes(data: string): string {
  return `${data.slice(8, 10)} ${mesCurto(data.slice(0, 7))}`;
}

/** `2026-12-05` vira "05 de dezembro". */
export function diaPorExtenso(data: string): string {
  return `${data.slice(8, 10)} de ${nomeDoMes(data.slice(0, 7))}`;
}

/** `2026-12-26` vira "Sábado"; dia útil sem o "-feira". */
export function diaDaSemana(data: string): string {
  const nome = DIA_DA_SEMANA.format(new Date(`${data}T00:00:00Z`)).replace('-feira', '');
  return `${nome.charAt(0).toUpperCase()}${nome.slice(1)}`;
}

/** O mês `passos` depois (ou antes, se negativo) de `mes`. */
export function mesVizinho(mes: string, passos: number): string {
  const data = primeiroDia(mes);
  data.setUTCMonth(data.getUTCMonth() + passos);
  return data.toISOString().slice(0, 7);
}
