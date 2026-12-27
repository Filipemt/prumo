import { hojeEmSaoPaulo } from './datas';

describe('hojeEmSaoPaulo', () => {
  for (const [instante, dia] of [
    // Já é dia 24 em UTC, mas ainda 23 em São Paulo.
    ['2026-12-24T01:30:00Z', '2026-12-23'],
    ['2026-12-23T03:00:00Z', '2026-12-23'],
    ['2026-12-23T02:59:59Z', '2026-12-22'],
    ['2027-01-01T02:00:00Z', '2026-12-31'],
  ]) {
    it(`${instante} é o dia ${dia}`, () => {
      expect(hojeEmSaoPaulo(new Date(instante))).toBe(dia);
    });
  }
});
