import { mesmaOrdem, mover, posicaoEm } from './arraste';

describe('contas do arraste', () => {
  it('a linha só troca quando o centro dela passa o da vizinha', () => {
    // A arrastada começou no topo, com o centro em 26; as outras, com alturas diferentes.
    const centros = [102, 178];

    expect([-10, 26, 27, 101, 103, 177, 179].map((centro) => posicaoEm(centros, centro))).toEqual([
      0, 0, 0, 0, 1, 1, 2,
    ]);
  });

  it('move para a posição pedida, sem passar das pontas', () => {
    expect(mover([1, 2, 3], 3, 0)).toEqual([3, 1, 2]);
    expect(mover([1, 2, 3], 1, 1)).toEqual([2, 1, 3]);
    expect(mover([1, 2, 3], 1, 9)).toEqual([2, 3, 1]);
    expect(mover([1, 2, 3], 1, -1)).toEqual([1, 2, 3]);
  });

  it('compara a ordem, não só o conjunto', () => {
    expect(mesmaOrdem([1, 2], [1, 2])).toBe(true);
    expect(mesmaOrdem([1, 2], [2, 1])).toBe(false);
  });
});
