import { Component, input } from '@angular/core';
import { Icone, NomeDoIcone } from './icone';

/**
 * Componente "Botão" do design. Variante é o "Tipo". O ícone é opcional.
 */
@Component({
  selector: 'button[appBotao]',
  imports: [Icone],
  host: { '[class]': 'variante()' },
  template: `
    @if (icone(); as nome) {
      <app-icone [nome]="nome" />
    }
    <ng-content />
  `,
  styles: `
    :host {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      justify-self: stretch;
      min-height: var(--alvo-toque);
      padding: 0 18px;
      border: 0;
      border-radius: var(--raio-botao);
      font-size: 14px;
      font-weight: 600;
    }

    app-icone {
      width: 14px;
      height: 14px;
    }

    :host([aria-disabled='true']) {
      cursor: default;
      opacity: 0.6;
    }

    :host(.primario) {
      background: var(--cor-destaque);
      color: var(--cor-sobre-destaque);
    }

    :host(.contorno) {
      border: 1px solid var(--cor-borda);
      background: var(--cor-superficie);
      color: var(--cor-texto);
    }

    :host(.secundario) {
      background: var(--cor-botao-secundario);
      color: var(--cor-sobre-botao-secundario);
    }
  `,
})
export class Botao {
  readonly variante = input<'primario' | 'secundario' | 'contorno'>('secundario');
  readonly icone = input<NomeDoIcone>();
}
