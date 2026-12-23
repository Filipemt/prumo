import { Component, input } from '@angular/core';
import { Icone } from './icone';

/** Componente "Link" do design, sobre o próprio link. Só o ícone no fim é usado. */
@Component({
  selector: 'a[appLink]',
  imports: [Icone],
  host: { '[class.icone-no-fim]': "icone() === 'fim'" },
  template: '<ng-content /><app-icone nome="seta" />',
  styles: `
    :host {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      color: var(--cor-destaque-valor);
      font-size: 14px;
      font-weight: 600;
      text-decoration: none;
    }
  `,
})
export class Link {
  readonly icone = input<'fim'>('fim');
}
