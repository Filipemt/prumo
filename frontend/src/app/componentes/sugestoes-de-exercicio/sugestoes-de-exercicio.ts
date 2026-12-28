import { Component, input, output } from '@angular/core';

/**
 * Componente "Sugestões de exercício" do design: os nomes já cadastrados e, por último, criar o
 * digitado. O foco fica no campo; quem a usa diz qual opção está ativa.
 */
@Component({
  selector: 'app-sugestoes-de-exercicio',
  templateUrl: './sugestoes-de-exercicio.html',
  styleUrl: './sugestoes-de-exercicio.css',
})
export class SugestoesDeExercicio {
  readonly id = input.required<string>();
  readonly nomes = input.required<readonly string[]>();
  /** O texto digitado, quando nenhum nome é igual a ele. */
  readonly criar = input<string | null>(null);
  readonly aviso = input('');
  readonly ativa = input(0);
  /** A posição escolhida; a de criar vem depois dos nomes. */
  readonly escolher = output<number>();
}
