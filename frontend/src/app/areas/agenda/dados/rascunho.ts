import { textoDaDescricao } from './descricao';
import type { Evento, PedidoDeEvento, Repeticao } from './evento';
import { momento, relogio } from './momento';
import { somarDias } from './periodo';

/** O que está nos campos do formulário, como foi digitado. */
export interface Rascunho {
  titulo: string;
  diaInteiro: boolean;
  dataInicial: string;
  dataFinal: string;
  horaInicial: string;
  horaFinal: string;
  repeticao: Repeticao;
  /** `''` é a cor padrão. */
  cor: string;
  local: string;
  descricao: string;
}

export type CampoDoEvento = keyof Rascunho;
export type ErrosDoEvento = Partial<Record<CampoDoEvento, string>>;

/** Na ordem da tela: o foco vai ao primeiro com erro. */
export const CAMPOS: readonly CampoDoEvento[] = [
  'titulo',
  'dataInicial',
  'horaInicial',
  'dataFinal',
  'horaFinal',
  'repeticao',
  'cor',
  'local',
  'descricao',
];

const FIM_ANTES = 'O fim não pode ser antes do início.';

/** Um evento novo no dia escolhido, na próxima hora cheia, com uma hora de duração. */
export function rascunhoNovo(dia: string, agora: number): Rascunho {
  const hora = Math.min(Math.floor(agora / 60) + 1, 23);
  return {
    titulo: '',
    diaInteiro: false,
    dataInicial: dia,
    dataFinal: hora === 23 ? somarDias(dia, 1) : dia,
    horaInicial: relogio(hora * 60),
    horaFinal: relogio(((hora + 1) % 24) * 60),
    repeticao: 'NAO_REPETE',
    cor: '',
    local: '',
    descricao: '',
  };
}

export function rascunhoDe(evento: Evento): Rascunho {
  const inicio = evento.diaInteiro ? null : momento(evento.inicio);
  const fim = evento.diaInteiro ? null : momento(evento.fim);
  // De dia inteiro para horário, o formulário sugere o expediente da manhã.
  return {
    titulo: evento.titulo,
    diaInteiro: evento.diaInteiro,
    dataInicial: inicio?.data ?? evento.inicio,
    dataFinal: fim?.data ?? evento.fim,
    horaInicial: inicio ? relogio(inicio.minutos) : '09:00',
    horaFinal: fim ? relogio(fim.minutos) : '10:00',
    repeticao: evento.repeticao,
    cor: evento.cor ?? '',
    local: evento.local ?? '',
    descricao: textoDaDescricao(evento.descricao),
  };
}

/** A data final anda com a inicial: o evento continua durando os mesmos dias. */
export function mudarDataInicial(rascunho: Rascunho, dataInicial: string): Rascunho {
  const { dataInicial: antes, dataFinal } = rascunho;
  if (!antes || !dataInicial || !dataFinal) {
    return { ...rascunho, dataInicial };
  }
  const dias = (Date.parse(dataInicial) - Date.parse(antes)) / 86_400_000;
  return { ...rascunho, dataInicial, dataFinal: somarDias(dataFinal, dias) };
}

function errosDe(rascunho: Rascunho): ErrosDoEvento {
  const { diaInteiro, dataInicial, dataFinal, horaInicial, horaFinal } = rascunho;
  const erros: ErrosDoEvento = {};
  if (!rascunho.titulo.trim()) {
    erros.titulo = 'Informe o título.';
  }
  for (const campo of ['dataInicial', 'dataFinal'] as const) {
    if (!rascunho[campo]) {
      erros[campo] = 'Informe a data.';
    }
  }
  for (const campo of ['horaInicial', 'horaFinal'] as const) {
    if (!diaInteiro && !rascunho[campo]) {
      erros[campo] = 'Informe o horário.';
    }
  }
  if (dataInicial && dataFinal && dataFinal < dataInicial) {
    erros.dataFinal = FIM_ANTES;
  } else if (!diaInteiro && dataInicial === dataFinal && horaFinal && horaFinal < horaInicial) {
    erros.horaFinal = FIM_ANTES;
  }
  return erros;
}

/** `original` é o evento em edição; `null` ao criar. */
export function conferir(
  rascunho: Rascunho,
  original: Evento | null,
): { erros: ErrosDoEvento } | { pedido: PedidoDeEvento } {
  const erros = errosDe(rascunho);
  if (Object.keys(erros).length > 0) {
    return { erros };
  }
  const { diaInteiro, dataInicial, dataFinal, repeticao, descricao } = rascunho;
  // Sem mudança no texto, o HTML que veio do Google volta como estava.
  const intacta = original && descricao === textoDaDescricao(original.descricao);
  return {
    pedido: {
      titulo: rascunho.titulo.trim(),
      diaInteiro,
      inicio: diaInteiro ? dataInicial : `${dataInicial}T${rascunho.horaInicial}`,
      fim: diaInteiro ? dataFinal : `${dataFinal}T${rascunho.horaFinal}`,
      cor: rascunho.cor || null,
      local: rascunho.local.trim() || null,
      descricao: (intacta ? original.descricao : descricao.trim()) || null,
      repeticao:
        repeticao === 'PERSONALIZADA' || repeticao === original?.repeticao ? null : repeticao,
    },
  };
}
