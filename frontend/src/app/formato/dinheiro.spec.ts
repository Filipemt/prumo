import { lerValor, lerValorReal, paraCampo } from './dinheiro';

describe('lerValor: o que se digita em reais', () => {
  for (const [texto, valor] of [
    ['45,90', 45.9],
    ['45', 45],
    ['0,07', 0.07],
    ['1.234,56', 1234.56],
    ['1234,56', 1234.56],
    ['1.000', 1000],
    ['  R$ 2,5 ', 2.5],
    ['999.999.999.999,99', 999999999999.99],
  ] as const) {
    it(`lê "${texto}" sem erro de arredondamento`, () => {
      expect(lerValor(texto)).toEqual({ valor });
    });
  }

  for (const [texto, erro] of [
    ['', 'Informe o valor.'],
    ['   ', 'Informe o valor.'],
    ['0', 'O valor deve ser maior que zero.'],
    ['0,00', 'O valor deve ser maior que zero.'],
    ['-10', 'O valor deve ser maior que zero.'],
    ['10,999', 'Use até 12 dígitos inteiros e 2 casas decimais.'],
    ['1.000.000.000.000,00', 'Use até 12 dígitos inteiros e 2 casas decimais.'],
    ['12.50', 'Valor inválido. Digite como 1.234,56.'],
    ['1,234.56', 'Valor inválido. Digite como 1.234,56.'],
    ['1e3', 'Valor inválido. Digite como 1.234,56.'],
    ['dez', 'Valor inválido. Digite como 1.234,56.'],
  ] as const) {
    it(`recusa "${texto}" com "${erro}"`, () => {
      expect(lerValor(texto)).toEqual({ erro });
    });
  }

  it('o valor recebido volta ao campo em formato brasileiro e é lido igual', () => {
    for (const valor of [0.1, 45.9, 1234.5, 999999999999.99]) {
      expect(lerValor(paraCampo(valor))).toEqual({ valor });
    }
    expect(paraCampo(1234.5)).toBe('1.234,50');
  });
});

describe('lerValorReal: o valor real de um saldo', () => {
  for (const [texto, valor] of [
    ['1.234,56', 1234.56],
    ['-1.234,56', -1234.56],
    ['−0,07', -0.07],
    ['R$ -2,5', -2.5],
    ['-R$ 2,5', -2.5],
    ['-999.999.999.999,99', -999999999999.99],
    ['0', 0],
    ['-0,00', 0],
  ] as const) {
    it(`lê "${texto}"`, () => {
      const lido = lerValorReal(texto);
      expect(lido).toEqual({ valor });
      // O menos zero não vai à API como negativo.
      expect(Object.is((lido as { valor: number }).valor, -0)).toBe(false);
    });
  }

  for (const [texto, erro] of [
    ['', 'Informe o valor.'],
    ['-', 'Valor inválido. Digite como 1.234,56.'],
    ['--1', 'Valor inválido. Digite como 1.234,56.'],
    ['-R$ -1', 'Valor inválido. Digite como 1.234,56.'],
    ['1,999', 'Use até 12 dígitos inteiros e 2 casas decimais.'],
  ] as const) {
    it(`recusa "${texto}" com "${erro}"`, () => {
      expect(lerValorReal(texto)).toEqual({ erro });
    });
  }
});
