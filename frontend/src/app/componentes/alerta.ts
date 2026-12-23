import { Component } from '@angular/core';
import { Icone } from './icone';

/** Componente "Alerta" do design: a mensagem de uma falha, junto do que a provocou. */
@Component({
  selector: 'app-alerta',
  imports: [Icone],
  host: { role: 'alert' },
  template: '<app-icone nome="erro" /><div><ng-content /></div>',
  styles: `
    :host {
      display: flex;
      align-items: flex-start;
      gap: 8px;
      padding: 12px;
      border-radius: var(--raio-item);
      background: var(--cor-perigo-suave);
      color: var(--cor-perigo);
      font-size: 13px;
      line-height: 1.4;
      overflow-wrap: anywhere;
    }

    app-icone {
      flex: none;
      margin-top: 1px;
    }
  `,
})
export class Alerta {}
