import { hojeNoFuso } from './datas';

describe('hojeNoFuso', () => {
  for (const [instante, fuso, dia] of [
    // Já é dia 24 em UTC, mas ainda 23 em São Paulo.
    ['2026-12-24T01:30:00Z', 'America/Sao_Paulo', '2026-12-23'],
    ['2026-12-23T03:00:00Z', 'America/Sao_Paulo', '2026-12-23'],
    ['2026-12-23T02:59:59Z', 'America/Sao_Paulo', '2026-12-22'],
    ['2027-01-01T02:00:00Z', 'America/Sao_Paulo', '2026-12-31'],
    // O caso da usuária: em São Paulo já é dia 30, em Nova York ainda é 29.
    ['2026-12-30T03:30:00Z', 'America/Sao_Paulo', '2026-12-30'],
    ['2026-12-30T03:30:00Z', 'America/New_York', '2026-12-29'],
    // O inverso: Tóquio já está no dia 30 quando São Paulo ainda está no 29.
    ['2026-12-29T20:00:00Z', 'America/Sao_Paulo', '2026-12-29'],
    ['2026-12-29T20:00:00Z', 'Asia/Tokyo', '2026-12-30'],
  ]) {
    it(`${instante} em ${fuso} é o dia ${dia}`, () => {
      expect(hojeNoFuso(new Date(instante), fuso)).toBe(dia);
    });
  }
});
