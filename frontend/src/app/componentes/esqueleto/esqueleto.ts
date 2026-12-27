import { Component } from '@angular/core';

/** Componente "Esqueleto" do design. O tamanho varia por uso e é de quem o usa. */
@Component({
  selector: 'app-esqueleto',
  host: { 'aria-hidden': 'true' },
  template: '',
  styles: `
    :host {
      display: block;
      border-radius: 8px;
      background: var(--cor-esqueleto);
    }
  `,
})
export class Esqueleto {}
