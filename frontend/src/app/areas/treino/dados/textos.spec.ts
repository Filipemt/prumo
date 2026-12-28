import { diaDeHoje, efeitoDaExclusao, emLista, quantidadeDeExercicios } from './textos';

describe('textos do treino', () => {
  it('o dia de hoje é o de São Paulo, também quando em UTC já é o seguinte', () => {
    expect(diaDeHoje(new Date('2026-12-28T02:59:00Z'))).toBe('DOMINGO');
    expect(diaDeHoje(new Date('2026-12-28T03:00:00Z'))).toBe('SEGUNDA');
  });

  it('lista os dias como se fala', () => {
    expect(emLista([])).toBe('Sem dia');
    expect(emLista(['segunda', 'quarta', 'sexta'])).toBe('segunda, quarta e sexta');
  });

  it('conta os exercícios no singular e no plural', () => {
    expect([0, 1, 2].map(quantidadeDeExercicios)).toEqual([
      'Nenhum exercício',
      '1 exercício',
      '2 exercícios',
    ]);
  });

  it('CA6: a confirmação fala dos dias que viram descanso', () => {
    expect(efeitoDaExclusao('X', [])).toBe('X é apagado. O histórico de treinos não muda.');
    expect(efeitoDaExclusao('X', ['quinta'])).toContain(', e quinta fica como descanso.');
  });
});
