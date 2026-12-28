import { compararCarga, lerCarga, resumoDaCarga, textoDaCarga } from './carga';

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

  it.each([
    [{ cargaGravada: 62.5, ultimaCarga: 60 }, '62,5 kg · +2,5 kg'],
    [{ cargaGravada: 22, ultimaCarga: 22 }, '22 kg · igual'],
    [{ cargaGravada: 14.7, ultimaCarga: 15 }, '14,7 kg · −0,3 kg'],
    [{ cargaGravada: 14, ultimaCarga: null }, '14 kg'],
    [{ cargaGravada: null, ultimaCarga: 60 }, 'Sem carga'],
    [{ feito: false, cargaGravada: 60 }, 'Não feito'],
    [{ pesoDoCorpo: true }, 'Peso do corpo'],
  ])('CA5: a linha do resumo de %o é "%s"', (mudanca, valor) => {
    const base = { pesoDoCorpo: false, feito: true, cargaGravada: null, ultimaCarga: null };
    expect(resumoDaCarga({ ...base, ...mudanca }).valor).toBe(valor);
  });

  it('CA5: compara a carga à última vez; sem uma das duas, não compara', () => {
    expect(compararCarga(82.5, 80)).toBe('subiu');
    expect(compararCarga(80, 80)).toBe('igual');
    expect(compararCarga(0, 80)).toBe('desceu');
    expect(compararCarga(null, 80)).toBeNull();
    expect(compararCarga(80, null)).toBeNull();
  });
});
