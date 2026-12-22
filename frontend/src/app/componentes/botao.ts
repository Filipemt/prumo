import { Component, input } from '@angular/core';

/** Componente "Botão" do design. Só a variante neutra é usada até aqui. */
@Component({
  selector: 'button[appBotao]',
  host: { '[class.botao-neutro]': "variante() === 'neutro'" },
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

    :host(.botao-neutro) {
      background: var(--cor-botao-neutro);
      color: var(--cor-sobre-botao-neutro);
    }
  `,
})
export class Botao {
  readonly variante = input<'neutro'>('neutro');
}
