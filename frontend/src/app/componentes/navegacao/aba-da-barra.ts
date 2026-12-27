import { Component, input } from '@angular/core';
import { Icone, NomeDoIcone } from '../botoes/icone';

/** Componente "Aba da barra" do design, sobre o próprio link. */
@Component({
  selector: 'a[appAbaDaBarra]',
  imports: [Icone],
  host: { '[class.ativo]': 'ativo()' },
  template: `
    <app-icone [nome]="icone()" />
    <ng-content />
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 4px;
      width: 56px;
      min-height: var(--alvo-toque);
      color: var(--cor-apoio);
      font-size: 11px;
      font-weight: 500;
      text-decoration: none;
    }

    :host(.ativo) {
      color: var(--cor-aba-ativa);
      font-weight: 600;
    }
  `,
})
export class AbaDaBarra {
  readonly icone = input.required<NomeDoIcone>();
  readonly ativo = input(false);
}
