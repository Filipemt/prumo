/** As contas do arraste, sem a tela. */

/**
 * A posição que a linha arrastada pede entre as outras: quantas ficam acima do centro dela. Os
 * `centros` são os das outras quando o arraste começou, para a resposta não mudar só porque a
 * lista se rearranjou.
 */
export function posicaoEm(centros: number[], centro: number): number {
  return centros.filter((outro) => outro < centro).length;
}

/** `ids` com `id` na posição pedida. */
export function mover(ids: number[], id: number, posicao: number): number[] {
  const outros = ids.filter((outro) => outro !== id);
  outros.splice(Math.max(0, Math.min(posicao, outros.length)), 0, id);
  return outros;
}

export function mesmaOrdem(a: number[], b: number[]): boolean {
  return a.length === b.length && a.every((id, indice) => id === b[indice]);
}
