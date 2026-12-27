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

/** O valor como se digita no campo: "1.234,50". */
export function paraCampo(valor: number): string {
  return SEM_MOEDA.format(valor);
}

/** Reais digitados: vírgula nos centavos e, se houver, ponto a cada três dígitos. */
const DIGITADO = /^(?:R\$\s*)?(-?)(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d+))?$/;

export type ValorLido = { valor: number } | { erro: string };

/** `null` se o texto não é um valor em reais. Zeros à esquerda não contam dígitos. */
function separar(texto: string) {
  const partes = DIGITADO.exec(texto);
  if (!partes) {
    return null;
  }
  const [, sinal, milhares, centavos = ''] = partes;
  const inteiro = milhares.replace(/\./g, '').replace(/^0+(?=\d)/, '');
  return { sinal, inteiro, centavos };
}

const INVALIDO = 'Valor inválido. Digite como 1.234,56.';
const LONGO = 'Use até 12 dígitos inteiros e 2 casas decimais.';

/**
 * Lê o texto do campo sem fazer conta: o número sai direto dos dígitos, então não há sobra de
 * ponto flutuante. Os limites e as mensagens são os da API. O sinal fica para quem chama.
 */
function ler(texto: string): { valor: number; negativo: boolean } | { erro: string } {
  if (!texto) {
    return { erro: 'Informe o valor.' };
  }
  const partes = separar(texto);
  if (!partes) {
    return { erro: INVALIDO };
  }
  const { sinal, inteiro, centavos } = partes;
  if (inteiro.length > 12 || centavos.length > 2) {
    return { erro: LONGO };
  }
  return { valor: Number(`${inteiro}.${centavos || '0'}`), negativo: !!sinal };
}

/** O valor de um lançamento: maior que zero. */
export function lerValor(texto: string): ValorLido {
  const lido = ler(texto.trim());
  if ('erro' in lido) {
    return lido;
  }
  const { valor, negativo } = lido;
  return negativo || valor === 0 ? { erro: 'O valor deve ser maior que zero.' } : { valor };
}

/**
 * Como `lerValor`, para o quanto há de verdade: aceita zero e negativo. O menos pode vir como a
 * tela o mostra ("−" ou "-R$ 2,50").
 */
export function lerValorReal(texto: string): ValorLido {
  const lido = ler(
    texto
      .trim()
      .replace(/−/g, '-')
      .replace(/^-\s*R\$\s*/, 'R$ -'),
  );
  if ('erro' in lido) {
    return lido;
  }
  const { valor, negativo } = lido;
  return { valor: negativo && valor ? -valor : valor };
}
