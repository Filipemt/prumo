import { DestroyRef, Injectable, Signal, computed, inject, signal } from '@angular/core';

type Acao = (origem: HTMLElement) => void;

/** O que o "+" da barra faz na tela aberta. Sem tela que o use, o botão fica sem ação. */
@Injectable({ providedIn: 'root' })
export class AcaoDeAdicionar {
  private readonly registrada = signal<{ acao: Acao; disponivel?: Signal<boolean> } | null>(null);
  readonly acao = computed(() => {
    const registrada = this.registrada();
    return registrada && (registrada.disponivel?.() ?? true) ? registrada.acao : null;
  });

  /** Vale enquanto a tela que chamou existir, e `disponivel` disser. Só em contexto de injeção. */
  usar(acao: Acao, disponivel?: Signal<boolean>): void {
    this.registrada.set({ acao, disponivel });
    inject(DestroyRef).onDestroy(() => this.registrada.set(null));
  }
}
