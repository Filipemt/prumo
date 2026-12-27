import { Component, input } from '@angular/core';

/** "Rótulo", "Caixa" e mensagem de erro, iguais em todos os campos. O controle vai dentro. */
@Component({
  selector: 'app-moldura-do-campo',
  template: `
    <label class="rotulo" [for]="para()">{{ rotulo() }}</label>
    <div class="caixa" [class.invalida]="erro()">
      <ng-content />
    </div>
    @if (erro()) {
      <p class="erro" [id]="para() + '-erro'">{{ erro() }}</p>
    }
  `,
  styleUrl: './moldura-do-campo.css',
})
export class MolduraDoCampo {
  readonly rotulo = input.required<string>();
  /** O `id` do controle; o do erro é ele com `-erro`. */
  readonly para = input.required<string>();
  readonly erro = input<string>();
}
