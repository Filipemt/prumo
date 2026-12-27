import { Component, ElementRef, input, viewChild } from '@angular/core';

/**
 * Componente "Cabeçalho de tela" do design. O "Tamanho" segue a largura da tela, como o do Halo.
 * A "Troca de mês" é projetada: no computador fica ao lado do título; no celular, à direita.
 */
@Component({
  selector: 'app-cabecalho-de-tela',
  templateUrl: './cabecalho-de-tela.html',
  styleUrl: './cabecalho-de-tela.css',
})
export class CabecalhoDeTela {
  readonly rotulo = input.required<string>();
  readonly titulo = input.required<string>();

  private readonly elemento = viewChild.required<ElementRef<HTMLElement>>('tituloDaTela');

  focarTitulo(): void {
    this.elemento().nativeElement.focus();
  }
}
