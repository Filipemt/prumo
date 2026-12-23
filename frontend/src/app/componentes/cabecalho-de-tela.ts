import { Component, input } from '@angular/core';

/**
 * Componente "Cabeçalho de tela" do design. O "Tamanho" segue a largura da tela, como o do Halo;
 * a variante com troca de mês entra quando uma tela precisar dela.
 */
@Component({
  selector: 'app-cabecalho-de-tela',
  template: `
    <p class="rotulo">{{ rotulo() }}</p>
    <h1 class="titulo-de-tela">{{ titulo() }}</h1>
  `,
  styles: `
    :host {
      display: grid;
      gap: 4px;
    }

    h1 {
      font-size: 34px;
    }

    @media (width >= 900px) {
      :host {
        gap: 6px;
      }

      h1 {
        font-size: 40px;
      }
    }
  `,
})
export class CabecalhoDeTela {
  readonly rotulo = input.required<string>();
  readonly titulo = input.required<string>();
}
