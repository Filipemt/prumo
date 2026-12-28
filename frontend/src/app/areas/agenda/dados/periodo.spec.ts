import { diasDe, periodoDaVisao, rotuloDoPeriodo, tituloDoPeriodo, vizinha } from './periodo';

describe('Período', () => {
  it('CA2: a semana começa no domingo e termina no sábado', () => {
    expect(periodoDaVisao('semana', '2026-12-23')).toEqual({
      inicio: '2026-12-20',
      fim: '2026-12-26',
    });
    expect(periodoDaVisao('semana', '2026-12-20').inicio).toBe('2026-12-20');
    expect(periodoDaVisao('semana', '2026-12-26').inicio).toBe('2026-12-20');
  });

  it('o dia consulta a semana inteira, para a faixa de dias', () => {
    expect(periodoDaVisao('dia', '2026-12-23')).toEqual(periodoDaVisao('semana', '2026-12-23'));
  });

  it('o mês vai do domingo antes do dia 1 ao sábado depois do último, em até 42 dias', () => {
    expect(periodoDaVisao('mes', '2026-12-15')).toEqual({
      inicio: '2026-11-29',
      fim: '2027-01-02',
    });
    expect(diasDe(periodoDaVisao('mes', '2027-02-10'))).toHaveLength(35);
    expect(diasDe(periodoDaVisao('mes', '2026-08-10'))).toHaveLength(42);
    expect(diasDe(periodoDaVisao('mes', '2026-02-10'))).toHaveLength(28);
  });

  it('CA3: avança e volta um dia, uma semana ou um mês, inclusive na virada do ano', () => {
    expect(vizinha('dia', '2026-12-31', 1)).toBe('2027-01-01');
    expect(vizinha('semana', '2027-01-02', -1)).toBe('2026-12-26');
    expect(vizinha('mes', '2027-01-31', 1)).toBe('2027-02-01');
    expect(vizinha('mes', '2027-01-31', -1)).toBe('2026-12-01');
  });

  it('dá o título do período como no desenho', () => {
    expect(tituloDoPeriodo('dia', '2026-12-20')).toBe('Domingo, 20');
    expect(tituloDoPeriodo('dia', '2026-12-21')).toBe('Segunda, 21');
    expect(tituloDoPeriodo('semana', '2026-12-23')).toBe('20 – 26 dez');
    expect(tituloDoPeriodo('semana', '2026-12-30')).toBe('27 dez – 2 jan');
    expect(tituloDoPeriodo('mes', '2026-12-23')).toBe('Dezembro 2026');
  });

  it('diz o mês ou o ano no rótulo quando o título sozinho não diz qual é', () => {
    expect(rotuloDoPeriodo('dia', '2026-12-25', '2026-12-20')).toBe('Agenda');
    expect(rotuloDoPeriodo('dia', '2027-01-04', '2026-12-20')).toBe('Agenda · janeiro 2027');
    expect(rotuloDoPeriodo('semana', '2027-03-04', '2026-12-20')).toBe('Agenda · 2027');
    expect(rotuloDoPeriodo('mes', '2027-03-04', '2026-12-20')).toBe('Agenda');
  });
});
