import { Component, input } from '@angular/core';

/** Lugar de uma área que ainda não foi construída. Não mostra dado nenhum. */
@Component({
  selector: 'app-pagina-provisoria',
  template: `
    <h1 class="titulo-de-tela">{{ titulo() }}</h1>
    <p class="texto-apoio">Esta área ainda não foi construída.</p>
  `,
  styles: `
    :host {
      display: grid;
      gap: 6px;
    }
  `,
})
export class PaginaProvisoria {
  readonly titulo = input.required<string>();
}
