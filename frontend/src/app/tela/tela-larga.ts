import { DOCUMENT } from '@angular/common';
import { InjectionToken, Signal, inject, signal } from '@angular/core';

/** A partir daqui cabem as três colunas do design; abaixo, vale a disposição do celular. */
const CONSULTA = '(width >= 1100px)';

/** Para as telas em que a disposição muda de estrutura, o que só o CSS não resolve. */
export const TELA_LARGA = new InjectionToken<Signal<boolean>>('TELA_LARGA', {
  providedIn: 'root',
  factory: () => {
    const consulta = inject(DOCUMENT).defaultView?.matchMedia?.(CONSULTA);
    const larga = signal(consulta?.matches ?? false);
    consulta?.addEventListener('change', (evento) => larga.set(evento.matches));
    return larga;
  },
});
