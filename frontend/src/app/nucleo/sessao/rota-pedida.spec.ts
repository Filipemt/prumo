import { guardarRotaPedida, retirarRotaPedida } from './rota-pedida';

const CHAVE = 'prumo.rota-pedida';

describe('Rota pedida', () => {
  afterEach(() => sessionStorage.clear());

  for (const url of [
    'https://exemplo.invalid/roubo',
    '//exemplo.invalid/roubo',
    '/\\exemplo.invalid',
    'javascript:alert(1)',
    'financas',
    '/entrar?erro=falha',
  ]) {
    it(`não guarda nem devolve "${url}"`, () => {
      guardarRotaPedida(url);
      expect(sessionStorage.getItem(CHAVE)).toBeNull();

      sessionStorage.setItem(CHAVE, url);
      expect(retirarRotaPedida()).toBeNull();
    });
  }

  it('devolve uma vez o caminho interno guardado', () => {
    guardarRotaPedida('/financas?mes=2026-12');

    expect(retirarRotaPedida()).toBe('/financas?mes=2026-12');
    expect(retirarRotaPedida()).toBeNull();
  });
});
