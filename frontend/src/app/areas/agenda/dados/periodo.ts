import { diaDaSemana, mesCurto, mesVizinho, nomeDoMes, tituloDoMes } from '@nucleo/formato/datas';

export type Visao = 'dia' | 'semana' | 'mes';

/** Datas `AAAA-MM-DD`, as duas inclusivas. */
export interface Periodo {
  inicio: string;
  fim: string;
}

const UM_DIA = 86_400_000;
const emUtc = (data: string) => new Date(`${data}T00:00:00Z`);

export function somarDias(data: string, dias: number): string {
  return new Date(emUtc(data).getTime() + dias * UM_DIA).toISOString().slice(0, 10);
}

export function diasDe({ inicio, fim }: Periodo): string[] {
  const total = (emUtc(fim).getTime() - emUtc(inicio).getTime()) / UM_DIA + 1;
  return Array.from({ length: total }, (_, i) => somarDias(inicio, i));
}

/** Do domingo ao sábado. */
function semanaDe(data: string): Periodo {
  const inicio = somarDias(data, -emUtc(data).getUTCDay());
  return { inicio, fim: somarDias(inicio, 6) };
}

/** O que consultar: no Dia, a semana da faixa de dias; no Mês, a grade inteira. */
export function periodoDaVisao(visao: Visao, data: string): Periodo {
  if (visao !== 'mes') {
    return semanaDe(data);
  }
  const mes = data.slice(0, 7);
  const ultimo = somarDias(`${mesVizinho(mes, 1)}-01`, -1);
  return { inicio: semanaDe(`${mes}-01`).inicio, fim: semanaDe(ultimo).fim };
}

/** A data do período seguinte (`1`) ou anterior (`-1`). No mês, o dia 1. */
export function vizinha(visao: Visao, data: string, passos: 1 | -1): string {
  if (visao === 'mes') {
    return `${mesVizinho(data.slice(0, 7), passos)}-01`;
  }
  return somarDias(data, visao === 'dia' ? passos : passos * 7);
}

export const numeroDoDia = (data: string) => Number(data.slice(8, 10));

/** `2026-12-05` vira "5 de dezembro". */
export function nomeDoDia(data: string): string {
  return `${numeroDoDia(data)} de ${nomeDoMes(data.slice(0, 7))}`;
}

const diaCurto = (data: string) => `${numeroDoDia(data)} ${mesCurto(data.slice(0, 7))}`;

export function tituloDoPeriodo(visao: Visao, data: string): string {
  if (visao === 'mes') {
    return tituloDoMes(data.slice(0, 7));
  }
  if (visao === 'dia') {
    return `${diaDaSemana(data)}, ${numeroDoDia(data)}`;
  }
  const { inicio, fim } = semanaDe(data);
  const mesmoMes = inicio.slice(0, 7) === fim.slice(0, 7);
  return `${mesmoMes ? numeroDoDia(inicio) : diaCurto(inicio)} – ${diaCurto(fim)}`;
}

export function rotuloDoPeriodo(visao: Visao, data: string, hoje: string): string {
  if (visao === 'dia' && data.slice(0, 7) !== hoje.slice(0, 7)) {
    return `Agenda · ${nomeDoMes(data.slice(0, 7))} ${data.slice(0, 4)}`;
  }
  if (visao === 'semana' && data.slice(0, 4) !== hoje.slice(0, 4)) {
    return `Agenda · ${data.slice(0, 4)}`;
  }
  return 'Agenda';
}
