import { DOCUMENT } from '@angular/common';
import { DestroyRef, inject, signal } from '@angular/core';
import { mesmaOrdem, mover, posicaoEm } from './arraste';

export interface Arraste {
  id: number;
  /** A ordem enquanto se arrasta; só vale ao soltar. */
  ids: number[];
}

/** Perto das bordas a página rola; a de baixo conta a barra inferior. */
const BORDA_DE_CIMA = 60;
const BORDA_DE_BAIXO = 110;

/**
 * Arraste de uma linha pela alça, com o mesmo código para toque e mouse. Ouve a janela, porque a
 * linha muda de lugar durante o gesto. `Esc` ou o gesto cancelado pelo sistema desfazem. Só na
 * construção do componente dono da lista, cujos filhos `li` são as linhas.
 */
export class Arrastar {
  private readonly documento = inject(DOCUMENT);
  readonly atual = signal<Arraste | null>(null);
  private parar: () => void = () => undefined;

  constructor(private readonly soltar: (ids: number[]) => void) {
    inject(DestroyRef).onDestroy(() => this.parar());
  }

  comecar(evento: PointerEvent, id: number, ids: number[], lista: HTMLElement): void {
    if (evento.button !== 0 || this.atual()) {
      return;
    }
    // Sem isto o mouse seleciona o texto das linhas enquanto arrasta.
    evento.preventDefault();
    const janela = this.documento.defaultView!;
    const linhas = [...lista.children] as HTMLElement[];
    const topo = lista.getBoundingClientRect().top;
    const centros = linhas.map((linha) => {
      const { top, height } = linha.getBoundingClientRect();
      return top - topo + height / 2;
    });
    const proprio = centros.splice(ids.indexOf(id), 1)[0];
    /** Quanto o ponteiro está abaixo do centro da linha que ele pegou. */
    const folga = evento.clientY - topo - proprio;
    this.atual.set({ id, ids });

    const andar = (movimento: PointerEvent) => {
      if (movimento.pointerId !== evento.pointerId) {
        return;
      }
      const y = movimento.clientY;
      if (y < BORDA_DE_CIMA) {
        janela.scrollBy(0, -12);
      } else if (y > janela.innerHeight - BORDA_DE_BAIXO) {
        janela.scrollBy(0, 12);
      }
      const posicao = posicaoEm(centros, y - lista.getBoundingClientRect().top - folga);
      this.atual.set({ id, ids: mover(ids, id, posicao) });
    };
    const terminar = (fim: PointerEvent) => {
      if (fim.pointerId !== evento.pointerId) {
        return;
      }
      const ordem = this.atual()!.ids;
      this.parar();
      if (fim.type === 'pointerup' && !mesmaOrdem(ordem, ids)) {
        this.soltar(ordem);
      }
    };
    const teclar = (tecla: KeyboardEvent) => {
      if (tecla.key === 'Escape') {
        this.parar();
      }
    };

    janela.addEventListener('pointermove', andar);
    janela.addEventListener('pointerup', terminar);
    janela.addEventListener('pointercancel', terminar);
    janela.addEventListener('keydown', teclar);
    this.parar = () => {
      janela.removeEventListener('pointermove', andar);
      janela.removeEventListener('pointerup', terminar);
      janela.removeEventListener('pointercancel', terminar);
      janela.removeEventListener('keydown', teclar);
      this.atual.set(null);
    };
  }
}
