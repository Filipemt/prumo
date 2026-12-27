import { Component, input } from '@angular/core';

/** Componente "Etiqueta" do design. Variante é o "Tipo"; o texto é de quem a usa. */
@Component({
  selector: 'app-etiqueta',
  host: { '[class]': 'tipo()' },
  template: '{{ rotulo() }}',
  styles: `
    :host {
      display: inline-block;
      padding: 2px 6px;
      border-radius: 6px;
      font-size: 11px;
      font-weight: 600;
    }

    :host(.ajuste) {
      background: var(--cor-esqueleto);
      color: var(--cor-apoio);
    }

    :host(.investimento) {
      background: var(--cor-destaque-suave);
      color: var(--cor-destaque-texto);
    }

    :host(.receita) {
      background: var(--cor-sucesso-suave);
      color: var(--cor-sucesso);
    }
  `,
})
export class Etiqueta {
  readonly tipo = input.required<'ajuste' | 'investimento' | 'receita'>();
  readonly rotulo = input.required<string>();
}
