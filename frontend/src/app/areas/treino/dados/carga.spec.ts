import { compararCarga, lerCarga, textoDaCarga } from './carga';

describe('carga', () => {
  it('aceita vírgula ou ponto, até 2 casas, de 0 a 9999,99; vazio apaga', () => {
    expect(lerCarga(' 82,5 ')).toEqual({ valor: 82.5 });
    expect(lerCarga('82.25')).toEqual({ valor: 82.25 });
    expect(lerCarga('0')).toEqual({ valor: 0 });
    expect(lerCarga('9999,99')).toEqual({ valor: 9999.99 });
    expect(lerCarga('')).toEqual({ valor: null });
  });

  it.each(['10000', '-1', '1,234', 'abc', '1e3', '1.000,5', ',5'])('recusa %s', (texto) => {
    expect(lerCarga(texto)).toHaveProperty('erro');
  });

  it('mostra a carga como se digita no Brasil', () => {
    expect(textoDaCarga(82.5)).toBe('82,5');
    expect(textoDaCarga(1500)).toBe('1500');
    expect(textoDaCarga(null)).toBe('');
  });

  it('CA5: compara a carga à última vez; sem uma das duas, não compara', () => {
    expect(compararCarga(82.5, 80)).toBe('subiu');
    expect(compararCarga(80, 80)).toBe('igual');
    expect(compararCarga(0, 80)).toBe('desceu');
    expect(compararCarga(null, 80)).toBeNull();
    expect(compararCarga(80, null)).toBeNull();
  });
});
