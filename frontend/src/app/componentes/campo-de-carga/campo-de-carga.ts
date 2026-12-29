import { Component, input, output } from '@angular/core';

/**
 * Componente "Campo de carga" do design. O "Estado" vem do valor (vazio ou preenchido), do foco e
 * do peso do corpo, que não tem campo.
 */
@Component({
  selector: 'app-campo-de-carga',
  host: { '[class.peso-do-corpo]': 'pesoDoCorpo()' },
  templateUrl: './campo-de-carga.html',
  styleUrl: './campo-de-carga.css',
})
export class CampoDeCarga {
  /** O texto do campo, no formato brasileiro. */
  readonly carga = input('');
  /** O nome acessível: diz de qual exercício é a carga. */
  readonly rotulo = input.required<string>();
  readonly pesoDoCorpo = input(false);
  /** O id da mensagem de erro, quando a carga é inválida. */
  readonly erro = input<string | null>(null);
  readonly somenteLeitura = input(false);
  readonly digitar = output<string>();
  /** Saiu do campo ou apertou Enter com um valor novo. */
  readonly confirmar = output<void>();
}
