import { Component, input } from '@angular/core';
import { Campo } from '../campo/campo';
import { MolduraDoCampo } from '../moldura-do-campo/moldura-do-campo';

/**
 * Componente "Campo numérico" do design. O valor é o texto digitado, no formato brasileiro; quem
 * o usa é que o interpreta.
 */
@Component({
  selector: 'app-campo-numerico',
  imports: [MolduraDoCampo],
  host: { '[class.sufixo]': 'sufixo()' },
  templateUrl: './campo-numerico.html',
  styleUrls: ['../campo/campo.css', './campo-numerico.css'],
})
export class CampoNumerico extends Campo {
  readonly unidade = input('');
  /** A unidade depois do número, como em "90 s". */
  readonly sufixo = input(false);
  /** O numérico não tem o sinal de menos em todo aparelho. */
  readonly teclado = input<'decimal' | 'numeric' | 'text'>('decimal');

  protected digitar(evento: Event): void {
    this.valor.set((evento.target as HTMLInputElement).value);
  }
}
