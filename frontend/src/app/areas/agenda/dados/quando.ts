import { diaDaSemana } from '@nucleo/formato/datas';
import type { Alcance, Evento, Repeticao } from './evento';
import { momento, relogio } from './momento';
import { diasDoEvento } from './organizar';
import { nomeDoDia } from './periodo';

export const NOMES_DA_REPETICAO: Record<Repeticao, string> = {
  NAO_REPETE: 'Não repete',
  DIARIA: 'Todo dia',
  SEMANAL: 'Toda semana',
  MENSAL: 'Todo mês',
  ANUAL: 'Todo ano',
  PERSONALIZADA: 'Personalizada',
};

export const NOMES_DO_ALCANCE: Record<Alcance, string> = {
  SOMENTE_ESTE: 'Somente este',
  ESTE_E_SEGUINTES: 'Este e os seguintes',
  TODOS: 'Todos',
};

const extenso = (data: string) => `${diaDaSemana(data)}, ${nomeDoDia(data)}`;

/** "Domingo, 20 de dezembro · 19:00 – 20:00"; com mais de um dia, de quando até quando. */
export function quandoDoEvento(evento: Evento): string {
  if (evento.diaInteiro) {
    const { primeiro, ultimo } = diasDoEvento(evento);
    const dias =
      primeiro === ultimo ? extenso(primeiro) : `${extenso(primeiro)} – ${extenso(ultimo)}`;
    return `${dias} · Dia todo`;
  }
  const inicio = momento(evento.inicio);
  const fim = momento(evento.fim);
  const [de, ate] = [relogio(inicio.minutos), relogio(fim.minutos)];
  return inicio.data === fim.data
    ? `${extenso(inicio.data)} · ${de} – ${ate}`
    : `${extenso(inicio.data)}, ${de} – ${extenso(fim.data)}, ${ate}`;
}
