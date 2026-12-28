import { Component, input, output } from '@angular/core';
import { Icone } from '../icone/icone';

/**
 * Componente "Dia da semana" do design, o botão inteiro. Sem `ficha` é "Descanso"; `hoje`
 * é o destaque do dia atual.
 */
@Component({
  selector: 'app-dia-da-semana',
  imports: [Icone],
  templateUrl: './dia-da-semana.html',
  styleUrl: './dia-da-semana.css',
})
export class DiaDaSemana {
  readonly sigla = input.required<string>();
  readonly nome = input.required<string>();
  readonly ficha = input<string | null>(null);
  readonly descricao = input<string | null>(null);
  readonly hoje = input(false);
  /** Leva o botão, para o foco voltar a ele. */
  readonly acionar = output<HTMLElement>();
}
