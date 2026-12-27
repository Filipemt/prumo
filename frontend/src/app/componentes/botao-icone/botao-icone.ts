import { Component, input } from '@angular/core';
import { Icone, NomeDoIcone } from '../icone/icone';

/**
 * Componente "Botão ícone" do design. Variante é o "Estado". Desativado continua focável
 * (`aria-disabled`), para o foco não se perder quando o botão chega ao limite. O desenho tem
 * 36 px; aqui o botão tem 44 px, a área de toque mínima do projeto, como o dono aprovou na tela.
 */
@Component({
  selector: 'button[appBotaoIcone]',
  imports: [Icone],
  host: { '[attr.aria-disabled]': 'desativado() || null' },
  template: '<app-icone [nome]="icone()" /><ng-content />',
  styles: `
    :host {
      display: flex;
      align-items: center;
      justify-content: center;
      width: var(--alvo-toque);
      min-height: var(--alvo-toque);
      padding: 0;
      border: 1px solid var(--cor-borda);
      border-radius: var(--raio-item);
      background: var(--cor-superficie);
      color: var(--cor-texto);
    }

    :host([aria-disabled]) {
      color: var(--cor-fraca);
      cursor: default;
      opacity: 0.6;
    }
  `,
})
export class BotaoIcone {
  readonly icone = input.required<NomeDoIcone>();
  readonly desativado = input(false);
}
