import { DOCUMENT } from '@angular/common';
import { DestroyRef, inject } from '@angular/core';

/**
 * Chama `reler` quando a tela volta a ficar visível: outro aparelho pode ter mudado o que ela
 * mostra. Só em contexto de injeção.
 */
export function relerAoVoltar(reler: () => void): void {
  const documento = inject(DOCUMENT);
  const aoMudar = () => {
    if (documento.visibilityState === 'visible') {
      reler();
    }
  };
  documento.addEventListener('visibilitychange', aoMudar);
  inject(DestroyRef).onDestroy(() => documento.removeEventListener('visibilitychange', aoMudar));
}
