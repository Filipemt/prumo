import { Component } from '@angular/core';
import { Icone } from '../icone/icone';

/** Componente "Botão adicionar" do design. */
@Component({
  selector: 'button[appBotaoAdicionar]',
  imports: [Icone],
  template: '<app-icone nome="adicionar" />',
  styles: `
    :host {
      display: grid;
      place-content: center;
      width: 52px;
      height: 52px;
      padding: 0;
      border: 0;
      border-radius: 26px;
      background: var(--cor-destaque);
      color: var(--cor-sobre-destaque);
    }

    app-icone {
      width: 14px;
      height: 14px;
    }
  `,
})
export class BotaoAdicionar {}
