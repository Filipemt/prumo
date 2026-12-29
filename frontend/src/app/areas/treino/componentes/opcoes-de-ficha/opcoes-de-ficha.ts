import { Component, input, output } from '@angular/core';
import { OpcaoDeFicha } from '@componentes/opcao-de-ficha/opcao-de-ficha';
import type { Opcao } from '../../dados/textos';

/** As fichas para escolher uma: tocar só seleciona; quem usa confirma. */
@Component({
  selector: 'app-opcoes-de-ficha',
  imports: [OpcaoDeFicha],
  templateUrl: './opcoes-de-ficha.html',
  styleUrl: './opcoes-de-ficha.css',
})
export class OpcoesDeFicha {
  readonly opcoes = input.required<Opcao[]>();
  readonly escolhida = input.required<number | null>();
  readonly desativadas = input(false);
  readonly escolher = output<number>();
}
