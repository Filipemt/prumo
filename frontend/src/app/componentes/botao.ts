import { Component, input } from '@angular/core';

/** Componente "Botão" do design. Variante é o "Tipo"; só o Secundário é usado. */
@Component({
  selector: 'button[appBotao]',
  host: { '[class.secundario]': "variante() === 'secundario'" },
  template: '<ng-content />',
  styles: `
    :host {
      justify-self: stretch;
      min-height: var(--alvo-toque);
      padding: 0 18px;
      border: 0;
      border-radius: var(--raio-botao);
      font-size: 14px;
      font-weight: 600;
    }

    :host(.secundario) {
      background: var(--cor-botao-secundario);
      color: var(--cor-sobre-botao-secundario);
    }
  `,
})
export class Botao {
  readonly variante = input<'secundario'>('secundario');
}
