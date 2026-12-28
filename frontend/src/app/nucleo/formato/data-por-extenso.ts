const DATA = new Intl.DateTimeFormat('pt-BR', {
  // O dia do Prumo é o de São Paulo, qualquer que seja o fuso do aparelho.
  timeZone: 'America/Sao_Paulo',
  weekday: 'long',
  day: 'numeric',
  month: 'long',
});

/** "segunda-feira, 28 de dezembro". */
export function dataPorExtenso(instante: Date): string {
  return DATA.format(instante);
}
