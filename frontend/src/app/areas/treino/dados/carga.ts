/** A carga em kg como texto: o campo aceita vírgula ou ponto, sem separador de milhar. */
const DIGITADA = /^\d{1,4}([.,]\d{1,2})?$/;
const NUMERO = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2, useGrouping: false });

export type CargaLida = { valor: number | null } | { erro: string };

/** Vazio apaga a carga. O limite é o da API: de 0 a 9999,99. */
export function lerCarga(texto: string): CargaLida {
  const limpo = texto.trim();
  if (!limpo) {
    return { valor: null };
  }
  return DIGITADA.test(limpo)
    ? { valor: Number(limpo.replace(',', '.')) }
    : { erro: 'Use um número de 0 a 9999,99.' };
}

export function textoDaCarga(carga: number | null): string {
  return carga === null ? '' : NUMERO.format(carga);
}

/** A linha de "Cargas de hoje": "62,5 kg · +2,5 kg", "22 kg · igual" ou o motivo de não ter. */
export function resumoDaCarga(exercicio: {
  pesoDoCorpo: boolean;
  feito: boolean;
  cargaGravada: number | null;
  ultimaCarga: number | null;
}): { valor: string; tom: 'texto' | 'apoio' } {
  const { pesoDoCorpo, feito, cargaGravada: carga, ultimaCarga } = exercicio;
  if (!feito || pesoDoCorpo || carga === null) {
    const valor = !feito ? 'Não feito' : pesoDoCorpo ? 'Peso do corpo' : 'Sem carga';
    return { valor, tom: 'apoio' };
  }
  const partes = [`${textoDaCarga(carga)} kg`];
  const rumo = compararCarga(carga, ultimaCarga);
  if (rumo) {
    const sinal = rumo === 'subiu' ? '+' : '−';
    const diferenca = `${sinal}${textoDaCarga(Math.abs(carga - ultimaCarga!))} kg`;
    partes.push(rumo === 'igual' ? 'igual' : diferenca);
  }
  return { valor: partes.join(' · '), tom: 'texto' };
}

export function compararCarga(
  carga: number | null,
  ultima: number | null,
): 'subiu' | 'igual' | 'desceu' | null {
  if (carga === null || ultima === null) {
    return null;
  }
  return carga > ultima ? 'subiu' : carga < ultima ? 'desceu' : 'igual';
}
