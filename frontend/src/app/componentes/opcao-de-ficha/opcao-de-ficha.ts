import { Component, input, output } from '@angular/core';

/**
 * Componente "Opção de ficha" do design, o botão inteiro. É um botão, e não um rádio,
 * porque escolher já grava: com as setas do rádio, só passar pela opção a gravaria.
 */
@Component({
  selector: 'app-opcao-de-ficha',
  templateUrl: './opcao-de-ficha.html',
  styleUrl: './opcao-de-ficha.css',
})
export class OpcaoDeFicha {
  readonly nome = input.required<string>();
  readonly texto = input.required<string>();
  readonly dias = input('');
  readonly escolhida = input(false);
  readonly desativada = input(false);
  readonly acionar = output<void>();
}
