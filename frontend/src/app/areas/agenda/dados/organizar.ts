import { mesCurto } from '@nucleo/formato/datas';
import type { Evento } from './evento';
import { momento, relogio } from './momento';
import { numeroDoDia, somarDias } from './periodo';

const UM_DIA_EM_MINUTOS = 1440;
/** Na grade, um evento ocupa pelo menos isto, para o título caber e não encobrir o seguinte. */
export const MINUTOS_MINIMOS = 30;

/** Um evento com horário dentro de um dia, com a posição entre os simultâneos. */
export interface HorarioNoDia {
  evento: Evento;
  inicio: number;
  fim: number;
  coluna: number;
  colunas: number;
}

/** Um evento da faixa "Dia todo" dentro de uma sequência de dias. */
export interface Barra {
  evento: Evento;
  coluna: number;
  dias: number;
  linha: number;
  continuaAntes: boolean;
  continuaDepois: boolean;
}

/** Primeiro e último dia ocupados. Terminar à meia-noite não ocupa o dia seguinte. */
export function diasDoEvento(evento: Evento): { primeiro: string; ultimo: string } {
  if (evento.diaInteiro) {
    return { primeiro: evento.inicio, ultimo: evento.fim };
  }
  const primeiro = momento(evento.inicio).data;
  const fim = momento(evento.fim);
  const ultimo = fim.minutos === 0 ? somarDias(fim.data, -1) : fim.data;
  return { primeiro, ultimo: ultimo < primeiro ? primeiro : ultimo };
}

/** Como no Google: dia inteiro e o que dura 24 h ou mais ficam na faixa de cima. */
export function ehDaFaixa(evento: Evento): boolean {
  const duracao = Date.parse(evento.fim) - Date.parse(evento.inicio);
  return evento.diaInteiro || duracao >= UM_DIA_EM_MINUTOS * 60_000;
}

const ocupa = (evento: Evento, data: string) => {
  const { primeiro, ultimo } = diasDoEvento(evento);
  return primeiro <= data && data <= ultimo;
};

/** Todos os do dia: primeiro os da faixa, depois pela hora. */
export function eventosDoDia(eventos: Evento[], data: string): Evento[] {
  const ordem = (evento: Evento) => (ehDaFaixa(evento) ? 0 : Date.parse(evento.inicio));
  return eventos.filter((evento) => ocupa(evento, data)).sort((a, b) => ordem(a) - ordem(b));
}

/** Onde o bloco é desenhado: o que começa perto da meia-noite sobe para caber no dia. */
export function naGrade({ inicio, fim }: { inicio: number; fim: number }) {
  const topo = Math.min(inicio, UM_DIA_EM_MINUTOS - MINUTOS_MINIMOS);
  return { topo, base: Math.max(fim, topo + MINUTOS_MINIMOS) };
}

/** Os com horário de um dia; os que se cruzam dividem a largura. */
export function horariosDoDia(eventos: Evento[], data: string): HorarioNoDia[] {
  const doDia = eventos
    .filter((evento) => !ehDaFaixa(evento) && ocupa(evento, data))
    .map((evento) => {
      const inicio = momento(evento.inicio);
      const fim = momento(evento.fim);
      return {
        evento,
        inicio: inicio.data < data ? 0 : inicio.minutos,
        fim: fim.data > data ? UM_DIA_EM_MINUTOS : fim.minutos,
        coluna: 0,
        colunas: 1,
      };
    })
    .sort((a, b) => a.inicio - b.inicio || b.fim - a.fim);

  let grupo: HorarioNoDia[] = [];
  /** Em que minuto cada coluna do grupo fica livre. */
  let livres: number[] = [];
  const fechar = () => grupo.forEach((item) => (item.colunas = livres.length));
  for (const item of doDia) {
    const { topo, base } = naGrade(item);
    if (livres.every((livre) => livre <= topo)) {
      fechar();
      grupo = [];
      livres = [];
    }
    const vaga = livres.findIndex((livre) => livre <= topo);
    item.coluna = vaga === -1 ? livres.length : vaga;
    livres[item.coluna] = base;
    grupo.push(item);
  }
  fechar();
  return doDia;
}

/** As barras de uma sequência de dias, cada uma na primeira linha livre. */
export function faixas(eventos: Evento[], dias: string[]): Barra[] {
  const inicioDaFaixa = dias[0];
  const fimDaFaixa = dias[dias.length - 1];
  const ocupadas: number[] = [];
  return eventos
    .filter(ehDaFaixa)
    .map((evento) => ({ evento, ...diasDoEvento(evento) }))
    .filter(({ primeiro, ultimo }) => primeiro <= fimDaFaixa && ultimo >= inicioDaFaixa)
    .sort((a, b) => a.primeiro.localeCompare(b.primeiro) || b.ultimo.localeCompare(a.ultimo))
    .map(({ evento, primeiro, ultimo }) => {
      const coluna = Math.max(dias.indexOf(primeiro), 0);
      const ate = ultimo > fimDaFaixa ? dias.length - 1 : dias.indexOf(ultimo);
      const vaga = ocupadas.findIndex((ocupada) => ocupada < coluna);
      const linha = vaga === -1 ? ocupadas.length : vaga;
      ocupadas[linha] = ate;
      return {
        evento,
        coluna,
        dias: ate - coluna + 1,
        linha,
        continuaAntes: primeiro < inicioDaFaixa,
        continuaDepois: ultimo > fimDaFaixa,
      };
    });
}

/** Quantas linhas de evento cabem num dia da grade do mês. */
const LINHAS_DO_MES = 3;

/**
 * Uma semana da grade do mês. Um dia com mais de três eventos mostra dois e "+N mais"; a barra que
 * não cabe em algum dos seus dias some de todos e conta em cada um.
 */
export function linhasDoMes(eventos: Evento[], dias: string[]) {
  const todas = faixas(eventos, dias);
  const porDia = dias.map((data) =>
    eventosDoDia(eventos, data).filter((evento) => !ehDaFaixa(evento)),
  );
  const cobre = (barra: Barra, i: number) => i >= barra.coluna && i < barra.coluna + barra.dias;
  const limites = porDia.map((horarios, i) => {
    const total = horarios.length + todas.filter((barra) => cobre(barra, i)).length;
    return total > LINHAS_DO_MES ? LINHAS_DO_MES - 1 : LINHAS_DO_MES;
  });
  const barras = todas.filter((barra) =>
    limites.every((limite, i) => !cobre(barra, i) || barra.linha < limite),
  );
  const horarios = porDia.map((doDia, i) => {
    const tomadas = barras.filter((barra) => cobre(barra, i)).map((barra) => barra.linha);
    const livres = [0, 1, 2].filter((linha) => linha < limites[i] && !tomadas.includes(linha));
    return doDia.slice(0, livres.length).map((evento, n) => ({ evento, linha: livres[n] }));
  });
  const ocultos = porDia.map((doDia, i) => {
    const escondidas = todas.filter((barra) => cobre(barra, i) && !barras.includes(barra));
    return doDia.length - horarios[i].length + escondidas.length;
  });
  return { barras, horarios, ocultos };
}

const diaCurto = (data: string) => `${numeroDoDia(data)} ${mesCurto(data.slice(0, 7))}`;

/** "09:00 – 09:45", "Dia todo" ou, nos de vários dias, de quando até quando. */
export function faixaDeHorario(evento: Evento): string {
  const { primeiro, ultimo } = diasDoEvento(evento);
  if (evento.diaInteiro) {
    return primeiro === ultimo ? 'Dia todo' : `${diaCurto(primeiro)} – ${diaCurto(ultimo)}`;
  }
  const inicio = relogio(momento(evento.inicio).minutos);
  const fim = relogio(momento(evento.fim).minutos);
  return ehDaFaixa(evento)
    ? `${diaCurto(primeiro)} ${inicio} – ${diaCurto(momento(evento.fim).data)} ${fim}`
    : `${inicio} – ${fim}`;
}
