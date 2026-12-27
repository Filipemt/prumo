/**
 * Larguras da Geist 300, em "em", já com o espaçamento de −0,03 do design. O CSS não mede o
 * texto, e uma média por caractere encolhia o número antes de precisar.
 */
const LARGURAS: Record<string, number> = {
  '0': 0.641,
  '1': 0.305,
  '2': 0.588,
  '3': 0.582,
  '4': 0.58,
  '5': 0.592,
  '6': 0.561,
  '7': 0.508,
  '8': 0.573,
  '9': 0.561,
  '.': 0.158,
  ',': 0.158,
  '−': 0.49,
};
/** Folga para o arredondamento do navegador. */
const FOLGA = 1.02;

export function larguraEmEm(texto: string): number {
  const soma = [...texto].reduce((total, c) => total + (LARGURAS[c] ?? 0.65), 0);
  return Number((soma * FOLGA).toFixed(3));
}
