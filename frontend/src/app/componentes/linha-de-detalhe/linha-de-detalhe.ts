import { NgTemplateOutlet } from '@angular/common';
import { Component, input, output } from '@angular/core';

/** Componente "Linha de detalhe" do design. Variante é a "Divisória". */
@Component({
  selector: 'li[appLinhaDeDetalhe]',
  imports: [NgTemplateOutlet],
  host: {
    '[class.divisoria]': 'divisoria()',
    '[class.quebra]': 'quebra()',
    '[class.quebravel]': 'quebravel()',
    '[class.acionavel]': 'acionavel()',
  },
  templateUrl: './linha-de-detalhe.html',
  styleUrl: './linha-de-detalhe.css',
})
export class LinhaDeDetalhe {
  readonly rotulo = input.required<string>();
  readonly valor = input.required<string>();
  readonly divisoria = input(true);
  /** O valor que não cabe ao lado do rótulo desce inteiro para a linha de baixo. */
  readonly quebra = input(false);
  /** Para o valor de texto livre, que quebra em várias linhas ao lado do rótulo, sem descer. */
  readonly quebravel = input(false);
  /** O design troca a cor do valor quando a linha é um gasto ou um valor em destaque. */
  readonly tom = input<'apoio' | 'texto' | 'gasto'>('apoio');
  /** A linha inteira vira um botão que abre o detalhe, com o "›" depois do valor. */
  readonly acionavel = input(false);
  /** Leva o botão, para o foco voltar a ele. */
  readonly acionar = output<HTMLElement>();
}
