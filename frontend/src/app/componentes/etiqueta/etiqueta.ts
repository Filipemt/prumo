import { Component, input } from '@angular/core';

/** Componente "Etiqueta" do design. Variante é o "Tipo"; o texto é de quem a usa. */
@Component({
  selector: 'app-etiqueta',
  host: { '[class]': 'tipo()' },
  templateUrl: './etiqueta.html',
  styleUrl: './etiqueta.css',
})
export class Etiqueta {
  readonly tipo = input.required<'ajuste' | 'investimento' | 'receita'>();
  readonly rotulo = input.required<string>();
}
