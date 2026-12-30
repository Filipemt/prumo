import { duracaoPorExtenso, horaDe, tempoDecorrido } from './tempo';

describe('tempo do treino', () => {
  it('CA3: mostra a hora do fuso e o tempo decorrido', () => {
    expect(horaDe('2026-12-28T02:05:00Z', 'America/Sao_Paulo')).toBe('23:05');
    expect(horaDe('2026-12-28T02:05:00Z', 'America/New_York')).toBe('21:05');
    expect(horaDe('2026-12-28T02:05:00Z', 'Asia/Tokyo')).toBe('11:05');
    const agora = new Date('2026-12-28T03:47:09Z');
    expect(tempoDecorrido('2026-12-28T02:05:00Z', agora)).toBe('01:42:09');
    expect(tempoDecorrido('2026-12-28T03:48:00Z', agora)).toBe('00:00:00');
  });

  it('CA5: a duração em minutos e, depois de uma hora, em horas', () => {
    expect(duracaoPorExtenso(2939)).toBe('48 min');
    expect(duracaoPorExtenso(3600)).toBe('1 h 00 min');
    expect(duracaoPorExtenso(6129)).toBe('1 h 42 min');
  });
});
