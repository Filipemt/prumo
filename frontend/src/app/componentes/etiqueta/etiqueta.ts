import { Component, input } from '@angular/core';

export type TipoDeEtiqueta = 'ajuste' | 'investimento' | 'receita' | 'vence-hoje' | 'diaria';

/** Componente "Etiqueta" do design. Variante é o "Tipo"; o texto é de quem a usa. */
@Component({
  selector: 'app-etiqueta',
  host: { '[class]': 'tipo()' },
  templateUrl: './etiqueta.html',
  styleUrl: './etiqueta.css',
})
export class Etiqueta {
  readonly tipo = input.required<TipoDeEtiqueta>();
  readonly rotulo = input.required<string>();
}
