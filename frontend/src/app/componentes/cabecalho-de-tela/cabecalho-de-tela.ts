import { Component, ElementRef, input, viewChild } from '@angular/core';

/**
 * Componente "Cabeçalho de tela" do design. O "Tamanho" segue a largura da tela, como o do Halo.
 * A "Troca de mês" é projetada: no computador fica ao lado do título; no celular, à direita.
 */
@Component({
  selector: 'app-cabecalho-de-tela',
  template: `
    <p class="rotulo">{{ rotulo() }}</p>
    <div class="linha">
      <h1 #tituloDaTela class="titulo-de-tela" tabindex="-1">{{ titulo() }}</h1>
      <ng-content />
    </div>
  `,
  styles: `
    :host {
      display: grid;
      gap: 4px;
    }

    .linha {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-end;
      justify-content: space-between;
      gap: 8px 12px;
    }

    h1 {
      font-size: 34px;
    }

    @media (width >= 900px) {
      :host {
        gap: 6px;
      }

      .linha {
        align-items: center;
        justify-content: flex-start;
        gap: 16px;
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

  private readonly elemento = viewChild.required<ElementRef<HTMLElement>>('tituloDaTela');

  focarTitulo(): void {
    this.elemento().nativeElement.focus();
  }
}
