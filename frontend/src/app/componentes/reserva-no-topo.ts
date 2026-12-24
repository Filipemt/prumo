import { DestroyRef, Directive, ElementRef, inject } from '@angular/core';

/**
 * Para um aviso preso no alto de uma folha: guarda a altura dele na rolagem, para o campo com
 * foco não parar debaixo dele.
 */
@Directive({ selector: '[appReservaNoTopo]' })
export class ReservaNoTopo {
  constructor() {
    const aviso = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    // O jsdom não mede tamanhos; quem confere é o Playwright.
    if (typeof ResizeObserver === 'undefined') {
      return;
    }
    let folha: HTMLElement | null = null;
    const observador = new ResizeObserver(() => {
      folha = aviso.closest('dialog');
      if (!folha) {
        return;
      }
      // O aviso para abaixo do respiro da folha; a folga é a do contorno do foco.
      const respiro = parseFloat(getComputedStyle(folha).paddingTop);
      folha.style.scrollPaddingTop = `${respiro + aviso.offsetHeight + 4}px`;
      // O aviso pode crescer por cima de quem já tem o foco.
      const foco = document.activeElement;
      if (foco && folha.contains(foco) && !aviso.contains(foco)) {
        foco.scrollIntoView({ block: 'nearest' });
      }
    });
    observador.observe(aviso);
    inject(DestroyRef).onDestroy(() => {
      observador.disconnect();
      folha?.style.removeProperty('scroll-padding-top');
    });
  }
}
