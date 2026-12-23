/** Formatação de dinheiro. Só formata o que a API manda: nada aqui soma ou recalcula. */
const EM_REAIS = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const SEM_MOEDA = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function emReais(valor: number): string {
  return EM_REAIS.format(valor);
}

/** O valor numa lista, com o sinal de `direcao` e sem "R$". */
export function comSinal(valor: number, direcao: number): string {
  return `${direcao < 0 ? '−' : '+'} ${SEM_MOEDA.format(Math.abs(valor))}`;
}

/** O valor de um gasto numa lista: a API o manda positivo. */
export function comoGasto(valor: number): string {
  return comSinal(valor, -1);
}

/** As três partes que o design desenha com tamanhos e cores diferentes. */
export function partesDoSaldo(valor: number) {
  const [inteiro, centavos] = SEM_MOEDA.format(Math.abs(valor)).split(',');
  return { negativo: valor < 0, inteiro, centavos: `,${centavos}` };
}
