import { Component } from '@angular/core';
import { Icone } from './icone';

/** Componente "Link" do design, sobre o próprio link. Só a variante com o ícone no fim é usada. */
@Component({
  selector: 'a[appLink]',
  imports: [Icone],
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
export class Link {}
