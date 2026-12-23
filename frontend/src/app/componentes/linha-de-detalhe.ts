import { Component, input } from '@angular/core';

/** Componente "Linha de detalhe" do design. Variante é a "Divisória". */
@Component({
  selector: 'li[appLinhaDeDetalhe]',
  host: { '[class.divisoria]': 'divisoria()' },
  template: `
    <span class="rotulo-da-linha">{{ rotulo() }}</span>
    <span class="valor" [class.gasto]="tom() === 'gasto'">{{ valor() }}</span>
  `,
  styles: `
    :host {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      min-height: 38px;
      padding-block: 8px;
      font-size: 13px;
      list-style: none;
    }

    :host(.divisoria) {
      border-bottom: 1px solid var(--cor-borda);
    }

    .rotulo-da-linha {
      min-width: 0;
      overflow-wrap: anywhere;
    }

    .valor {
      flex: none;
      color: var(--cor-apoio);
      white-space: nowrap;
    }

    .gasto {
      color: var(--cor-perigo);
    }
  `,
})
export class LinhaDeDetalhe {
  readonly rotulo = input.required<string>();
  readonly valor = input.required<string>();
  readonly divisoria = input(true);
  /** O design troca a cor do valor quando a linha é um gasto. */
  readonly tom = input<'apoio' | 'gasto'>('apoio');
}
