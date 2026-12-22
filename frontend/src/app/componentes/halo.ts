import { Component, input } from '@angular/core';

/** Componente "Halo" do design. Só o de Entrar tem o ponto. A posição é de quem o usa. */
@Component({
  selector: 'app-halo',
  host: { 'aria-hidden': 'true', '[class.entrar]': "variante() === 'entrar'" },
  template: '',
  styles: `
    :host {
      display: block;
      background: var(--halo-interno);
      pointer-events: none;
    }

    :host(.entrar) {
      background: var(--halo-entrar);
    }

    :host(.entrar)::after {
      position: absolute;
      inset: 0;
      width: 8px;
      height: 8px;
      margin: auto;
      border-radius: 50%;
      background: var(--cor-destaque);
      content: '';
    }

    @media (width >= 900px) {
      :host(.entrar)::after {
        width: 10px;
        height: 10px;
      }
    }
  `,
})
export class Halo {
  readonly variante = input<'interno' | 'entrar'>('interno');
}
