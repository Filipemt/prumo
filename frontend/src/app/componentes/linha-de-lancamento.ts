import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, input, output } from '@angular/core';
import { Etiqueta } from './etiqueta';

export type TipoDaLinha = 'gasto' | 'receita' | 'investimento' | 'ajuste';

/**
 * Componente "Linha de lançamento" do design. Variante é o "Tipo", que dá a cor do valor e a da
 * etiqueta; o gasto não tem etiqueta. Com `acionavel`, a linha inteira é um botão.
 */
@Component({
  selector: 'li[appLinhaDeLancamento]',
  imports: [Etiqueta, NgTemplateOutlet],
  host: { '[class]': 'tipo()' },
  template: `
    <ng-template #conteudo>
      <span class="texto">
        <span class="descricao" [title]="descricao()">{{ descricao() }}</span>
        @if (etiqueta() || detalhes()) {
          <span class="detalhes">
            @if (etiqueta(); as tipoDaEtiqueta) {
              <app-etiqueta [tipo]="tipoDaEtiqueta" [rotulo]="rotuloDaEtiqueta()" />
            }
            <span>{{ detalhes() }}</span>
          </span>
        }
      </span>
      <span class="valor">{{ valor() }}</span>
    </ng-template>
    @if (acionavel()) {
      <button type="button" class="conteudo" (click)="acionar.emit($any($event.currentTarget))">
        <ng-container [ngTemplateOutlet]="conteudo" />
      </button>
    } @else {
      <div class="conteudo">
        <ng-container [ngTemplateOutlet]="conteudo" />
      </div>
    }
  `,
  styles: `
    :host {
      list-style: none;
    }

    .conteudo {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 4px 16px;
      width: 100%;
      /* Sem a segunda linha, só o respiro não chega à área de toque. */
      min-height: var(--alvo-toque);
      padding: 12px 0;
    }

    button {
      border: 0;
      background: none;
      color: inherit;
      text-align: left;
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
  readonly acionavel = input(false);
  /** Leva o botão, para o foco voltar a ele. */
  readonly acionar = output<HTMLElement>();

  protected readonly etiqueta = computed(() => {
    const tipo = this.tipo();
    return tipo === 'gasto' ? null : tipo;
  });
}
