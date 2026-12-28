import { Component, input, output } from '@angular/core';
import { BotaoIcone } from '../botao-icone/botao-icone';
import { Checkbox } from '../checkbox/checkbox';
import { Etiqueta } from '../etiqueta/etiqueta';
import type { EtiquetaDaTarefa } from '../linha-de-tarefa/linha-de-tarefa';

/**
 * Componente "Linha de tarefa editável" do design: alça, marcação, título, etiqueta e editar. O
 * "Estado" é `concluida` ou `arrastando`. A alça também move pelas setas do teclado.
 */
@Component({
  selector: 'li[appLinhaDeTarefaEditavel]',
  imports: [BotaoIcone, Checkbox, Etiqueta],
  host: { '[class.feita]': 'concluida()', '[class.arrastando]': 'arrastando()' },
  templateUrl: './linha-de-tarefa-editavel.html',
  styleUrl: './linha-de-tarefa-editavel.css',
})
export class LinhaDeTarefaEditavel {
  readonly titulo = input.required<string>();
  readonly concluida = input.required<boolean>();
  readonly etiqueta = input<EtiquetaDaTarefa | null>(null);
  readonly arrastando = input(false);

  readonly alternar = output<void>();
  /** Leva o botão, para o foco voltar a ele. */
  readonly editar = output<HTMLElement>();
  /** A alça foi pressionada: começa o arraste. */
  readonly pegar = output<PointerEvent>();
  /** Uma posição acima (-1) ou abaixo (1), pelo teclado. */
  readonly mover = output<-1 | 1>();

  protected marcar(evento: Event): void {
    evento.preventDefault();
    this.alternar.emit();
  }

  protected teclar(evento: KeyboardEvent): void {
    const passo = evento.key === 'ArrowUp' ? -1 : evento.key === 'ArrowDown' ? 1 : null;
    if (passo) {
      evento.preventDefault();
      this.mover.emit(passo);
    }
  }
}
