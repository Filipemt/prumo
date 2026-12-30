import { formatador } from '@nucleo/formato/formatador';

/** Bom dia das 5h ao meio-dia, boa tarde até as 18h, boa noite no resto, na hora do `fuso`. */
export function saudacao(instante: Date, fuso: string): string {
  const hora = Number(
    formatador('pt-BR', { timeZone: fuso, hour: '2-digit', hourCycle: 'h23' })
      .formatToParts(instante)
      .find((parte) => parte.type === 'hour')?.value,
  );
  if (hora >= 5 && hora < 12) {
    return 'Bom dia';
  }
  return hora >= 12 && hora < 18 ? 'Boa tarde' : 'Boa noite';
}

/**
 * Saudação com o primeiro nome da conta. Quando o Google não manda o nome, o backend grava o
 * e-mail no lugar; aí a saudação sai sem ele.
 */
export function saudacaoComNome(instante: Date, fuso: string, nome = ''): string {
  const [primeiro] = nome.trim().split(/\s+/);
  const vocativo = primeiro && !primeiro.includes('@') ? `, ${primeiro}` : '';
  return `${saudacao(instante, fuso)}${vocativo}.`;
}
