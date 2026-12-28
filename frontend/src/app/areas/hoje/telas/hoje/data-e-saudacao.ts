/** O dia do Prumo é o de São Paulo, qualquer que seja o fuso do aparelho. */
const FUSO = 'America/Sao_Paulo';

const HORA = new Intl.DateTimeFormat('pt-BR', {
  timeZone: FUSO,
  hour: '2-digit',
  hourCycle: 'h23',
});

/** Bom dia das 5h ao meio-dia, boa tarde até as 18h, boa noite no resto. */
export function saudacao(instante: Date): string {
  const hora = Number(HORA.formatToParts(instante).find((parte) => parte.type === 'hour')?.value);
  if (hora >= 5 && hora < 12) {
    return 'Bom dia';
  }
  return hora >= 12 && hora < 18 ? 'Boa tarde' : 'Boa noite';
}

/**
 * Saudação com o primeiro nome da conta. Quando o Google não manda o nome, o backend grava o
 * e-mail no lugar; aí a saudação sai sem ele.
 */
export function saudacaoComNome(instante: Date, nome = ''): string {
  const [primeiro] = nome.trim().split(/\s+/);
  const vocativo = primeiro && !primeiro.includes('@') ? `, ${primeiro}` : '';
  return `${saudacao(instante)}${vocativo}.`;
}
