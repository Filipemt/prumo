import { Component, computed, input, output } from '@angular/core';
import { CampoDeCarga } from '../campo-de-carga/campo-de-carga';
import { Checkbox } from '../checkbox/checkbox';

let linhas = 0;

/**
 * Componente "Linha de exercício" do design. Variante é o "Estado": `previa` mostra a ordem; nas
 * outras, "Feito" é o `feito` e "Em edição" é o foco no campo da carga.
 */
@Component({
  selector: 'li[appLinhaDeExercicio]',
  imports: [CampoDeCarga, Checkbox],
  templateUrl: './linha-de-exercicio.html',
  styleUrl: './linha-de-exercicio.css',
})
export class LinhaDeExercicio {
  readonly nome = input.required<string>();
  /** "4 × 10 · descanso 90 s". */
  readonly detalhe = input.required<string>();
  /** A carga da última vez, como se lê; `null` quando não há. */
  readonly ultimaCarga = input<string | null>(null);
  readonly previa = input(false);
  readonly ordem = input(0);
  readonly pesoDoCorpo = input(false);
  readonly feito = input(false);
  readonly carga = input('');
  /** A mensagem de uma carga que não pode ser salva. */
  readonly erro = input<string>();
  readonly desativada = input(false);
  readonly marcar = output<boolean>();
  readonly digitar = output<string>();
  readonly confirmar = output<void>();

  protected readonly idDoErro = `erro-da-carga-${++linhas}`;
  protected readonly ultima = computed(() => {
    if (this.pesoDoCorpo()) {
      // Fora da prévia, quem diz "Peso do corpo" é o campo.
      return this.previa() ? 'Peso do corpo' : null;
    }
    return this.ultimaCarga() === null ? null : `Última vez: ${this.ultimaCarga()} kg`;
  });
}
