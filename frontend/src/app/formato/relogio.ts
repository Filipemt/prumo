import { InjectionToken } from '@angular/core';

/** O "agora" da aplicação. Os testes o trocam por um instante fixo. */
export const RELOGIO = new InjectionToken<() => Date>('relogio', {
  providedIn: 'root',
  factory: () => () => new Date(),
});
