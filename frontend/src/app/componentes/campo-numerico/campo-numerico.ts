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
  template: `
    <app-moldura-do-campo [rotulo]="rotulo()" [para]="id" [erro]="erro()">
      <span class="unidade" aria-hidden="true">{{ unidade() }}</span>
      <input
        #controle
        type="text"
        [attr.inputmode]="teclado()"
        autocomplete="off"
        [id]="id"
        [name]="nome()"
        [attr.aria-invalid]="erro() ? 'true' : null"
        [attr.aria-describedby]="idDoErro()"
        [attr.data-foco-inicial]="focoInicial() || null"
        (input)="digitar($event)"
      />
    </app-moldura-do-campo>
  `,
  styleUrl: '../campo/campo.css',
  styles: `
    .unidade {
      color: var(--cor-apoio);
      font-size: 12px;
    }

    input {
      font-size: 16px;
      font-weight: 500;
    }
  `,
})
export class CampoNumerico extends Campo {
  readonly unidade = input('');
  /** O numérico não tem o sinal de menos em todo aparelho. */
  readonly teclado = input<'decimal' | 'text'>('decimal');

  protected digitar(evento: Event): void {
    this.valor.set((evento.target as HTMLInputElement).value);
  }
}
