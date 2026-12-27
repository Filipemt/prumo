import { Component, input } from '@angular/core';
import { Icone, NomeDoIcone } from '../botoes/icone';

/** Componente "Item do menu" do design, sobre o próprio link. */
@Component({
  selector: 'a[appItemDoMenu]',
  imports: [Icone],
  host: { '[class.ativo]': 'ativo()' },
  template: `
    <app-icone [nome]="icone()" />
    <ng-content />
  `,
  styles: `
    :host {
      display: flex;
      align-items: center;
      gap: 12px;
      min-height: var(--alvo-toque);
      padding: 0 12px;
      border-radius: var(--raio-item);
      color: var(--cor-apoio);
      font-size: 14px;
      font-weight: 500;
      text-decoration: none;
    }

    :host(.ativo) {
      background: var(--cor-destaque-suave);
      color: var(--cor-destaque-texto);
      font-weight: 600;
    }
  `,
})
export class ItemDoMenu {
  readonly icone = input.required<NomeDoIcone>();
  readonly ativo = input(false);
}
