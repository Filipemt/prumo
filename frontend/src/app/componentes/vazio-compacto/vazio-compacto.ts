import { Component, input } from '@angular/core';

/** Componente "Vazio compacto" do design: uma linha dentro de um painel. */
@Component({
  selector: 'app-vazio-compacto',
  template: '<p class="texto-apoio">{{ texto() }}</p>',
  styles: `
    :host {
      display: block;
      padding-block: 20px;
      text-align: center;
    }
  `,
})
export class VazioCompacto {
  readonly texto = input.required<string>();
}
