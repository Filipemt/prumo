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

export function compararCarga(
  carga: number | null,
  ultima: number | null,
): 'subiu' | 'igual' | 'desceu' | null {
  if (carga === null || ultima === null) {
    return null;
  }
  return carga > ultima ? 'subiu' : carga < ultima ? 'desceu' : 'igual';
}
