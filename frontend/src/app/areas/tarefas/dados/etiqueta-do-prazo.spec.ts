import { etiquetaDoPrazo } from './etiqueta-do-prazo';

describe('etiqueta do prazo', () => {
  it('sem prazo, não há etiqueta', () => {
    expect(etiquetaDoPrazo(null, '2026-12-27')).toBeNull();
  });

  it('no próprio dia, "Vence hoje"', () => {
    expect(etiquetaDoPrazo('2026-12-27', '2026-12-27')).toEqual({
      tipo: 'vence-hoje',
      rotulo: 'Vence hoje',
    });
  });

  it('em outro dia, "até" com o dia e o mês', () => {
    expect(etiquetaDoPrazo('2027-01-05', '2026-12-27')).toEqual({
      tipo: 'ajuste',
      rotulo: 'até 05 jan',
    });
  });
});
