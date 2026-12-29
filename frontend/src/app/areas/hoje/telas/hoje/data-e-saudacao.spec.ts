import { dataPorExtenso } from '@nucleo/formato/data-por-extenso';
import { saudacao, saudacaoComNome } from './data-e-saudacao';

/** Instante dado no relógio de São Paulo (UTC−3, sem horário de verão). */
const emSaoPaulo = (horario: string) => new Date(`${horario}-03:00`);

describe('CA2: saudação conforme o horário de São Paulo', () => {
  for (const [horario, esperada] of [
    ['04:59:59', 'Boa noite'],
    ['05:00:00', 'Bom dia'],
    ['11:59:59', 'Bom dia'],
    ['12:00:00', 'Boa tarde'],
    ['17:59:59', 'Boa tarde'],
    ['18:00:00', 'Boa noite'],
    ['00:00:00', 'Boa noite'],
  ]) {
    it(`às ${horario} é "${esperada}"`, () => {
      expect(saudacao(emSaoPaulo(`2026-12-22T${horario}`))).toBe(esperada);
    });
  }
});

describe('CA2: data em America/Sao_Paulo', () => {
  it('no último segundo do dia ainda é o mesmo dia, embora em UTC já seja o seguinte', () => {
    expect(dataPorExtenso(emSaoPaulo('2026-12-22T23:59:59'))).toBe('terça-feira, 22 de dezembro');
  });

  it('à meia-noite vira o dia', () => {
    expect(dataPorExtenso(emSaoPaulo('2026-12-23T00:00:00'))).toBe('quarta-feira, 23 de dezembro');
  });
});

describe('saudacaoComNome', () => {
  const manha = emSaoPaulo('2026-12-22T09:00:00');

  for (const [nome, esperada] of [
    ['Maria da Silva', 'Bom dia, Maria.'],
    ['  Ana  ', 'Bom dia, Ana.'],
    ['usuario.teste@example.com', 'Bom dia.'],
    ['', 'Bom dia.'],
    [undefined, 'Bom dia.'],
  ] as const) {
    it(`com o nome ${JSON.stringify(nome)}, escreve "${esperada}"`, () => {
      expect(saudacaoComNome(manha, nome)).toBe(esperada);
    });
  }
});
