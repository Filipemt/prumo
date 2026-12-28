import { Component, input } from '@angular/core';

/**
 * Componente "Painel" do design. Variante é o "Tamanho": `mobile` fixa o do celular; `da-tela`
 * segue a largura, com o do computador a partir de 900 px.
 */
@Component({
  selector: '[appPainel]',
  host: {
    '[class.mobile]': "tamanho() === 'mobile'",
    '[class.da-tela]': "tamanho() === 'da-tela'",
  },
  templateUrl: './painel.html',
  styleUrl: './painel.css',
})
export class Painel {
  readonly tamanho = input<'mobile' | 'da-tela'>('mobile');
}
