import {
  Directive,
  ElementRef,
  afterRenderEffect,
  computed,
  input,
  model,
  viewChild,
} from '@angular/core';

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

  /** O `input` ou o `textarea` marcado com `#controle`. O `select` cuida do próprio valor. */
  private readonly controle = viewChild<ElementRef<HTMLInputElement>>('controle');

  constructor() {
    // Só escreve o que o controle ainda não informa. Uma data pela metade informa "", e
    // reescrever esse "" apagaria o dia, o mês e o ano já digitados.
    afterRenderEffect(() => {
      const controle = this.controle()?.nativeElement;
      const valor = this.valor();
      if (controle && controle.value !== valor) {
        controle.value = valor;
      }
    });
  }
}
