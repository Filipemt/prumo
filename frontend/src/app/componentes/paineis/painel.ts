import { Component, input } from '@angular/core';

/**
 * Componente "Painel" do design. Variante é o "Tamanho": `mobile` fixa o do celular; `da-tela`
 * segue a largura, com o do computador a partir de 900 px.
 */
@Component({
  selector: '[appPainel]',
  host: {
    '[class.mobile]': "tamanho() === 'mobile'",
    '[class.da-tela]': "tamanho() === 'da-tela'",
  },
  template: '<ng-content />',
  styles: `
    :host {
      display: grid;
      align-content: start;
      border: 1px solid var(--cor-borda);
      border-radius: var(--raio-painel);
      background: var(--cor-superficie);
    }

    :host(.mobile),
    :host(.da-tela) {
      gap: 16px;
      padding: 18px;
    }

    @media (width >= 900px) {
      :host(.da-tela) {
        padding: 24px;
      }
    }
  `,
})
export class Painel {
  readonly tamanho = input<'mobile' | 'da-tela'>('mobile');
}
