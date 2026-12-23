/** Formatação de dinheiro e mês. Só formata o que a API manda: nada aqui soma ou recalcula. */
const EM_REAIS = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const SEM_MOEDA = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const NOME_DO_MES = new Intl.DateTimeFormat('pt-BR', { month: 'long', timeZone: 'UTC' });

export function emReais(valor: number): string {
  return EM_REAIS.format(valor);
}

/** O valor de um gasto numa lista: a API o manda positivo. */
export function comoGasto(valor: number): string {
  return `− ${SEM_MOEDA.format(valor)}`;
}

/** As três partes que o design desenha com tamanhos e cores diferentes. */
export function partesDoSaldo(valor: number) {
  const [inteiro, centavos] = SEM_MOEDA.format(Math.abs(valor)).split(',');
  return { negativo: valor < 0, inteiro, centavos: `,${centavos}` };
}

/** `AAAA-MM` vira o nome do mês. */
export function nomeDoMes(mes: string): string {
  return NOME_DO_MES.format(new Date(`${mes}-01T00:00:00Z`));
}
