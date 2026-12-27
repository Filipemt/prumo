import { Component, input } from '@angular/core';

/** Lugar de uma área que ainda não foi construída. Não mostra dado nenhum. */
@Component({
  selector: 'app-pagina-provisoria',
  templateUrl: './pagina-provisoria.html',
  styleUrl: './pagina-provisoria.css',
})
export class PaginaProvisoria {
  readonly titulo = input.required<string>();
}
