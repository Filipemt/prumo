import { Component, input } from '@angular/core';

/** Componente "Painel" do design. Variante é o "Tamanho"; só o Mobile é usado. */
@Component({
  selector: '[appPainel]',
  host: { '[class.mobile]': "tamanho() === 'mobile'" },
  template: '<ng-content />',
  styles: `
    :host {
      display: grid;
      border: 1px solid var(--cor-borda);
      border-radius: var(--raio-painel);
      background: var(--cor-superficie);
    }

    :host(.mobile) {
      gap: 16px;
      padding: 18px;
    }
  `,
})
export class Painel {
  readonly tamanho = input<'mobile'>('mobile');
}
