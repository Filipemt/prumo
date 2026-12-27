import { Component, computed, input, output } from '@angular/core';
import { Etiqueta } from '../etiqueta/etiqueta';

export type TipoDaLinha = 'gasto' | 'receita' | 'investimento' | 'ajuste';

/**
 * Componente "Linha de lançamento" do design. Variante é o "Tipo", que dá a cor do valor e a da
 * etiqueta; o gasto não tem etiqueta. A linha inteira é um botão.
 */
@Component({
  selector: 'li[appLinhaDeLancamento]',
  imports: [Etiqueta],
  host: { '[class]': 'tipo()' },
  templateUrl: './linha-de-lancamento.html',
  styleUrl: './linha-de-lancamento.css',
})
export class LinhaDeLancamento {
  readonly tipo = input.required<TipoDaLinha>();
  readonly descricao = input.required<string>();
  readonly detalhes = input.required<string>();
  readonly valor = input.required<string>();
  readonly rotuloDaEtiqueta = input('');
  /** Leva o botão, para o foco voltar a ele. */
  readonly acionar = output<HTMLElement>();

  protected readonly etiqueta = computed(() => {
    const tipo = this.tipo();
    return tipo === 'gasto' ? null : tipo;
  });
}
