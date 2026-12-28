import { Component, input, output } from '@angular/core';
import { BotaoIcone } from '../botao-icone/botao-icone';

/**
 * Componente "Linha de exercício da ficha" do design: alça, número e, recolhida, o resumo com o
 * lápis; `aberta`, os campos que quem a usa projeta. A alça também move pelas setas do teclado.
 */
@Component({
  selector: 'li[appLinhaDeExercicioDaFicha]',
  imports: [BotaoIcone],
  host: { '[class.aberta]': 'aberta()', '[class.arrastando]': 'arrastando()' },
  templateUrl: './linha-de-exercicio-da-ficha.html',
  styleUrl: './linha-de-exercicio-da-ficha.css',
})
export class LinhaDeExercicioDaFicha {
  readonly numero = input.required<number>();
  readonly nome = input.required<string>();
  readonly resumo = input.required<string>();
  readonly aberta = input(false);
  readonly arrastando = input(false);

  readonly abrir = output<void>();
  /** A alça foi pressionada: começa o arraste. */
  readonly pegar = output<PointerEvent>();
  /** Uma posição acima (-1) ou abaixo (1), pelo teclado. */
  readonly mover = output<-1 | 1>();

  protected teclar(evento: KeyboardEvent): void {
    const passo = evento.key === 'ArrowUp' ? -1 : evento.key === 'ArrowDown' ? 1 : null;
    if (passo) {
      evento.preventDefault();
      this.mover.emit(passo);
    }
  }
}
