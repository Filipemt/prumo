import { Directive, computed, input, model } from '@angular/core';

let campos = 0;

/** O que os campos do design têm em comum: rótulo, valor e a mensagem de erro ligada a eles. */
@Directive()
export abstract class Campo {
  readonly rotulo = input.required<string>();
  readonly nome = input.required<string>();
  readonly valor = model.required<string>();
  readonly erro = input<string>();
  /** Recebe o foco quando a folha que o contém abre. */
  readonly focoInicial = input(false);

  protected readonly id = `campo-${++campos}`;
  protected readonly idDoErro = computed(() => (this.erro() ? `${this.id}-erro` : null));
}
