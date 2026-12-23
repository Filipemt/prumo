import { Component, input } from '@angular/core';
import { Campo } from './campo';

/**
 * Componente "Campo numérico" do design. O valor é o texto digitado, no formato brasileiro; quem
 * o usa é que o interpreta.
 */
@Component({
  selector: 'app-campo-numerico',
  template: `
    <label class="rotulo" [for]="id">{{ rotulo() }}</label>
    <div class="caixa" [class.invalida]="erro()">
      <span class="unidade" aria-hidden="true">{{ unidade() }}</span>
      <input
        type="text"
        inputmode="decimal"
        autocomplete="off"
        [id]="id"
        [name]="nome()"
        [value]="valor()"
        [attr.aria-invalid]="erro() ? 'true' : null"
        [attr.aria-describedby]="idDoErro()"
        [attr.data-foco-inicial]="focoInicial() || null"
        (input)="digitar($event)"
      />
    </div>
    @if (erro()) {
      <p class="erro" [id]="idDoErro()">{{ erro() }}</p>
    }
  `,
  styleUrl: './campo.css',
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

  protected digitar(evento: Event): void {
    this.valor.set((evento.target as HTMLInputElement).value);
  }
}
