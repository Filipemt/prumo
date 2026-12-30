import { InjectionToken } from '@angular/core';

/** O fuso que o backend assume quando o aparelho não diz o dele. */
export const FUSO_PADRAO = 'America/Sao_Paulo';

/** O id IANA do fuso do aparelho, como `America/New_York`. */
export function fusoDoAparelho(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || FUSO_PADRAO;
}

/**
 * O fuso de quem usa, lido a cada vez: quem viaja muda de fuso com o app aberto. O dia do Prumo
 * vira nele, e os testes o trocam por um fixo.
 */
export const FUSO = new InjectionToken<() => string>('fuso', {
  providedIn: 'root',
  factory: () => fusoDoAparelho,
});
