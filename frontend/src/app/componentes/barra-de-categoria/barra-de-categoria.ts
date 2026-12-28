import { Component, input } from '@angular/core';

/** Componente "Barra de categoria" do design. A largura vem pronta, de 0 a 100. */
@Component({
  selector: 'li[appBarraDeCategoria]',
  templateUrl: './barra-de-categoria.html',
  styleUrl: './barra-de-categoria.css',
})
export class BarraDeCategoria {
  readonly nome = input.required<string>();
  readonly percentual = input.required<number>();
  readonly valor = input.required<string>();
  readonly largura = input.required<number>();
}
