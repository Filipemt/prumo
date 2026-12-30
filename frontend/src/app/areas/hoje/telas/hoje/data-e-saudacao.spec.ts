import { dataPorExtenso } from '@nucleo/formato/data-por-extenso';
import { saudacao, saudacaoComNome } from './data-e-saudacao';

const SAO_PAULO = 'America/Sao_Paulo';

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
      expect(saudacao(emSaoPaulo(`2026-12-22T${horario}`), SAO_PAULO)).toBe(esperada);
    });
  }
});

describe('CA2: data em America/Sao_Paulo', () => {
  it('no último segundo do dia ainda é o mesmo dia, embora em UTC já seja o seguinte', () => {
    expect(dataPorExtenso(emSaoPaulo('2026-12-22T23:59:59'), SAO_PAULO)).toBe(
      'terça-feira, 22 de dezembro',
    );
  });

  it('à meia-noite vira o dia', () => {
    expect(dataPorExtenso(emSaoPaulo('2026-12-23T00:00:00'), SAO_PAULO)).toBe(
      'quarta-feira, 23 de dezembro',
    );
  });
});

describe('data e saudação no fuso de quem acessa', () => {
  // 00h30 do dia 30 em São Paulo, 22h30 do dia 29 em Nova York, 12h30 do dia 30 em Tóquio.
  const instante = new Date('2026-12-30T03:30:00Z');

  for (const [fuso, data, saudacaoEsperada] of [
    ['America/Sao_Paulo', 'quarta-feira, 30 de dezembro', 'Boa noite'],
    ['America/New_York', 'terça-feira, 29 de dezembro', 'Boa noite'],
    ['Asia/Tokyo', 'quarta-feira, 30 de dezembro', 'Boa tarde'],
  ]) {
    it(`em ${fuso} é "${data}" e "${saudacaoEsperada}"`, () => {
      expect(dataPorExtenso(instante, fuso)).toBe(data);
      expect(saudacao(instante, fuso)).toBe(saudacaoEsperada);
    });
  }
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
      expect(saudacaoComNome(manha, SAO_PAULO, nome)).toBe(esperada);
    });
  }
});
