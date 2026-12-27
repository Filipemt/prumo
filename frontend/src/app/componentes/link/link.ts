import { Component, input } from '@angular/core';
import { Icone, NomeDoIcone } from '../icone/icone';

/**
 * Componente "Link" do design, sobre o próprio link ou botão. Variante é a posição do "Ícone".
 */
@Component({
  selector: 'a[appLink], button[appLink]',
  imports: [Icone],
  host: { '[class.inicio]': "icone() === 'inicio'" },
  template: `
    @if (icone() === 'inicio') {
      <app-icone [nome]="nome()" />
    }
    <ng-content />
    @if (icone() === 'fim') {
      <app-icone [nome]="nome()" />
    }
  `,
  styles: `
    :host {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 0;
      border: 0;
      background: none;
      color: var(--cor-destaque-valor);
      font-size: 14px;
      font-weight: 600;
      text-decoration: none;
    }

    :host(.inicio) {
      gap: 6px;
      font-size: 13px;
    }

    :host(.inicio) app-icone {
      width: 14px;
      height: 14px;
    }
  `,
})
export class Link {
  readonly icone = input<'inicio' | 'fim' | 'nenhum'>('fim');
  readonly nome = input<NomeDoIcone>('seta');
}
