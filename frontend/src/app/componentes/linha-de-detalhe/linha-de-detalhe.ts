import { Component, input } from '@angular/core';

/** Componente "Linha de detalhe" do design. Variante é a "Divisória". */
@Component({
  selector: 'li[appLinhaDeDetalhe]',
  host: { '[class.divisoria]': 'divisoria()' },
  templateUrl: './linha-de-detalhe.html',
  styleUrl: './linha-de-detalhe.css',
})
export class LinhaDeDetalhe {
  readonly rotulo = input.required<string>();
  readonly valor = input.required<string>();
  readonly divisoria = input(true);
  /** O design troca a cor do valor quando a linha é um gasto. */
  readonly tom = input<'apoio' | 'gasto'>('apoio');
}
