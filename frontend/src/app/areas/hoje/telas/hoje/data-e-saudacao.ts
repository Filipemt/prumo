/** O dia do Prumo é o de São Paulo, qualquer que seja o fuso do aparelho. */
const FUSO = 'America/Sao_Paulo';

const DATA = new Intl.DateTimeFormat('pt-BR', {
  timeZone: FUSO,
  weekday: 'long',
  day: 'numeric',
  month: 'long',
});

const HORA = new Intl.DateTimeFormat('pt-BR', {
  timeZone: FUSO,
  hour: '2-digit',
  hourCycle: 'h23',
});

export function dataPorExtenso(instante: Date): string {
  return DATA.format(instante);
}

/** Bom dia das 5h ao meio-dia, boa tarde até as 18h, boa noite no resto. */
export function saudacao(instante: Date): string {
  const hora = Number(HORA.formatToParts(instante).find((parte) => parte.type === 'hour')?.value);
  if (hora >= 5 && hora < 12) {
    return 'Bom dia';
  }
  return hora >= 12 && hora < 18 ? 'Boa tarde' : 'Boa noite';
}
