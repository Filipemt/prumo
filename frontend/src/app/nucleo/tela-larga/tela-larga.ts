import { DOCUMENT } from '@angular/common';
import { InjectionToken, Signal, inject, signal } from '@angular/core';

/** Se a consulta de mídia vale agora, acompanhando as mudanças. */
function consultaDeMidia(consulta: string): () => Signal<boolean> {
  return () => {
    const midia = inject(DOCUMENT).defaultView?.matchMedia?.(consulta);
    const vale = signal(midia?.matches ?? false);
    midia?.addEventListener('change', (evento) => vale.set(evento.matches));
    return vale;
  };
}

/** Para as telas em que a disposição muda de estrutura, o que só o CSS não resolve. */
export const TELA_LARGA = new InjectionToken<Signal<boolean>>('TELA_LARGA', {
  providedIn: 'root',
  // A partir daqui cabem as três colunas do design; abaixo, vale a disposição do celular.
  factory: consultaDeMidia('(width >= 1100px)'),
});

/** A partir daqui há o menu lateral e as telas usam o desenho do computador. */
export const TELA_DE_COMPUTADOR = new InjectionToken<Signal<boolean>>('TELA_DE_COMPUTADOR', {
  providedIn: 'root',
  factory: consultaDeMidia('(width >= 900px)'),
});
