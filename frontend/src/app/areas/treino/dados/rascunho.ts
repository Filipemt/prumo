import { Exercicio, Ficha, PedidoDeFicha } from './ficha';

/** Um exercício na edição: os números são o texto digitado. */
export interface ExercicioEmEdicao {
  /** Identifica a linha enquanto a tela existe, mesmo que ela mude de lugar. */
  chave: number;
  nome: string;
  series: string;
  repeticoes: string;
  descanso: string;
  pesoDoCorpo: boolean;
}

export interface Rascunho {
  nome: string;
  descricao: string;
  exercicios: ExercicioEmEdicao[];
}

export type CampoDoExercicio = 'nome' | 'series' | 'repeticoes' | 'descanso';

/** Chaves: `nome`, `descricao`, `exercicios` e `<chave>.<campo>`. */
export type ErrosDaFicha = Partial<Record<string, string>>;

export const MAXIMO_DE_EXERCICIOS = 100;
const MAXIMO_DE_TEXTO = 200;
const MAIOR_INTEIRO = 2_147_483_647;

const CAMPOS_DA_API = {
  nome: 'nome',
  series: 'series',
  repeticoes: 'repeticoes',
  descansoSegundos: 'descanso',
} as const;

let chaves = 0;

export function exercicioNovo(): ExercicioEmEdicao {
  return {
    chave: ++chaves,
    nome: '',
    series: '',
    repeticoes: '',
    descanso: '',
    pesoDoCorpo: false,
  };
}

export function rascunhoDe(ficha: Ficha): Rascunho {
  return {
    nome: ficha.nome,
    descricao: ficha.descricao ?? '',
    exercicios: ficha.exercicios.map((e) => ({
      chave: ++chaves,
      nome: e.nome,
      series: String(e.series),
      repeticoes: String(e.repeticoes),
      descanso: String(e.descansoSegundos),
      pesoDoCorpo: e.pesoDoCorpo,
    })),
  };
}

function erroDoTexto(texto: string): string | undefined {
  return texto.trim().length > MAXIMO_DE_TEXTO
    ? `Use até ${MAXIMO_DE_TEXTO} caracteres.`
    : undefined;
}

function erroDoNumero(texto: string, minimo: number): string | undefined {
  const limpo = texto.trim();
  if (!/^\d+$/.test(limpo) || Number(limpo) < minimo) {
    return `Use ${minimo} ou mais.`;
  }
  return Number(limpo) > MAIOR_INTEIRO ? 'Use um número menor.' : undefined;
}

export function validar({ nome, descricao, exercicios }: Rascunho): ErrosDaFicha {
  const erros: ErrosDaFicha = {
    nome: nome.trim() ? erroDoTexto(nome) : 'Informe o nome.',
    descricao: erroDoTexto(descricao),
  };
  for (const e of exercicios) {
    erros[`${e.chave}.nome`] = e.nome.trim() ? erroDoTexto(e.nome) : 'Informe o nome.';
    erros[`${e.chave}.series`] = erroDoNumero(e.series, 1);
    erros[`${e.chave}.repeticoes`] = erroDoNumero(e.repeticoes, 1);
    erros[`${e.chave}.descanso`] = erroDoNumero(e.descanso, 0);
  }
  return Object.fromEntries(Object.entries(erros).filter(([, mensagem]) => mensagem));
}

export function pedidoDe({ nome, descricao, exercicios }: Rascunho): PedidoDeFicha {
  return {
    nome: nome.trim(),
    descricao: descricao.trim() || null,
    exercicios: exercicios.map((e): Exercicio => ({
      nome: e.nome.trim(),
      series: Number(e.series),
      repeticoes: Number(e.repeticoes),
      descansoSegundos: Number(e.descanso),
      pesoDoCorpo: e.pesoDoCorpo,
    })),
  };
}

/** Os campos que a API pode apontar num 400, para o pedido com estes exercícios. */
export function camposDaApi(total: number): string[] {
  const doExercicio = Array.from({ length: total }, (_, i) =>
    Object.keys(CAMPOS_DA_API).map((campo) => `exercicios[${i}].${campo}`),
  ).flat();
  return ['nome', 'descricao', 'exercicios', ...doExercicio];
}

/** Troca a posição que a API informa pela chave da linha que foi enviada nela. */
export function errosDaApi(erros: ErrosDaFicha, enviados: ExercicioEmEdicao[]): ErrosDaFicha {
  return Object.fromEntries(
    Object.entries(erros).map(([campo, mensagem]) => {
      const achado = /^exercicios\[(\d+)\]\.(\w+)$/.exec(campo);
      const nome = achado && CAMPOS_DA_API[achado[2] as keyof typeof CAMPOS_DA_API];
      return [achado ? `${enviados[Number(achado[1])].chave}.${nome}` : campo, mensagem];
    }),
  );
}

/** "4 × 10 · descanso 90 s · peso do corpo". */
export function resumoDoExercicio(e: ExercicioEmEdicao): string {
  const vazio = (texto: string) => texto.trim() || '—';
  const peso = e.pesoDoCorpo ? ' · peso do corpo' : '';
  return `${vazio(e.series)} × ${vazio(e.repeticoes)} · descanso ${vazio(e.descanso)} s${peso}`;
}
