import { Component, input } from '@angular/core';
import { Icone } from './icone';

/** Componente "Estado de erro" do design: ícone, título, texto e, se houver, uma ação. */
@Component({
  selector: 'app-estado-de-erro',
  imports: [Icone],
  host: { role: 'alert' },
  template: `
    <span class="selo"><app-icone nome="erro" /></span>
    <div class="mensagem">
      <h2>{{ titulo() }}</h2>
      <p class="texto-apoio">{{ texto() }}</p>
    </div>
    <ng-content />
  `,
  styles: `
    :host {
      display: grid;
      justify-items: center;
      gap: 16px;
      width: 100%;
      max-width: 358px;
      padding: 32px 22px 28px;
      border: 1px solid var(--cor-borda);
      border-radius: var(--raio-painel);
      background: var(--cor-superficie);
      text-align: center;
    }

    .selo {
      display: grid;
      place-content: center;
      width: 48px;
      height: 48px;
      border-radius: 24px;
      background: var(--cor-perigo-suave);
      color: var(--cor-perigo);
    }

    .selo app-icone {
      width: 22px;
      height: 22px;
    }

    .mensagem {
      display: grid;
      gap: 6px;
    }

    h2 {
      font-size: 16px;
      font-weight: 600;
    }
  `,
})
export class EstadoDeErro {
  readonly titulo = input.required<string>();
  readonly texto = input.required<string>();
}
