import { Component, computed, input } from '@angular/core';
import { Etiqueta } from './etiqueta';

export type TipoDaLinha = 'gasto' | 'receita' | 'investimento' | 'ajuste';

/**
 * Componente "Linha de lançamento" do design. Variante é o "Tipo", que dá a cor do valor e a da
 * etiqueta; o gasto não tem etiqueta.
 */
@Component({
  selector: 'li[appLinhaDeLancamento]',
  imports: [Etiqueta],
  host: { '[class]': 'tipo()' },
  template: `
    <div class="texto">
      <p class="descricao" [title]="descricao()">{{ descricao() }}</p>
      <p class="detalhes">
        @if (etiqueta(); as tipoDaEtiqueta) {
          <app-etiqueta [tipo]="tipoDaEtiqueta" [rotulo]="rotuloDaEtiqueta()" />
        }
        <span>{{ detalhes() }}</span>
      </p>
    </div>
    <p class="valor">{{ valor() }}</p>
  `,
  styles: `
    :host {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 4px 16px;
      padding-block: 12px;
      list-style: none;
    }

    /* O "Fio" do design, entre uma linha e outra. */
    :host(:not(:first-child)) {
      border-top: 1px solid var(--cor-fio);
    }

    .texto {
      display: grid;
      /* Sem este mínimo, um valor alto espremia a descrição em vez de descer. */
      flex: 1 1 10rem;
      gap: 4px;
      min-width: 0;
      overflow-wrap: anywhere;
    }

    /* Como no board "Texto longo": a descrição para na segunda linha. */
    .descricao {
      display: -webkit-box;
      overflow: hidden;
      font-size: 14px;
      -webkit-box-orient: vertical;
      -webkit-line-clamp: 2;
    }

    .detalhes {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
      color: var(--cor-apoio);
      font-size: 12px;
    }

    .valor {
      flex: none;
      margin-left: auto;
      font-size: 14px;
      font-weight: 500;
      white-space: nowrap;
    }

    :host(.gasto) .valor {
      color: var(--cor-perigo);
    }

    :host(.receita) .valor {
      color: var(--cor-sucesso);
    }
  `,
})
export class LinhaDeLancamento {
  readonly tipo = input.required<TipoDaLinha>();
  readonly descricao = input.required<string>();
  readonly detalhes = input.required<string>();
  readonly valor = input.required<string>();
  readonly rotuloDaEtiqueta = input('');

  protected readonly etiqueta = computed(() => {
    const tipo = this.tipo();
    return tipo === 'gasto' ? null : tipo;
  });
}
