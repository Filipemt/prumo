import { Component, input } from '@angular/core';

/** Componente "Halo" do design. Só o de Entrar tem o ponto. A posição é de quem o usa. */
@Component({
  selector: 'app-halo',
  host: { 'aria-hidden': 'true', '[class.entrar]': "variante() === 'entrar'" },
  template: '',
  styles: `
    /* O "Tamanho" do design segue a largura da tela: Mobile até 899 px, Desktop daí em diante. */
    :host {
      display: block;
      width: 360px;
      height: 360px;
      background: var(--halo-interno);
      pointer-events: none;
    }

    /* Em grade, o ponto fica no centro qualquer que seja a posição que a tela der ao Halo. */
    :host(.entrar) {
      display: grid;
      place-content: center;
      background: var(--halo-entrar);
    }

    :host(.entrar)::after {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: var(--cor-destaque);
      content: '';
    }

    @media (width >= 900px) {
      :host {
        width: 520px;
        height: 520px;
      }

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
