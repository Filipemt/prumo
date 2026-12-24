import { DestroyRef, Injectable, inject, signal } from '@angular/core';

type Acao = (origem: HTMLElement) => void;

/** O que o "+" da barra faz na tela aberta. Sem tela que o use, o botão fica sem ação. */
@Injectable({ providedIn: 'root' })
export class AcaoDeAdicionar {
  private readonly acaoAtual = signal<Acao | null>(null);
  readonly acao = this.acaoAtual.asReadonly();

  /** Vale enquanto a tela que chamou existir. Só em contexto de injeção. */
  usar(acao: Acao): void {
    this.acaoAtual.set(acao);
    inject(DestroyRef).onDestroy(() => this.acaoAtual.set(null));
  }
}
