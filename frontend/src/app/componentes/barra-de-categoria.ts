import { Component, input } from '@angular/core';

/** Componente "Barra de categoria" do design. A largura vem pronta, de 0 a 100. */
@Component({
  selector: 'li[appBarraDeCategoria]',
  template: `
    <p class="linha">
      <span class="nome">{{ nome() }}</span>
      <span class="numeros">
        <span class="percentual">{{ percentual() }}%</span>
        <span class="valor">{{ valor() }}</span>
      </span>
    </p>
    <div class="barra" aria-hidden="true">
      <div class="preenchimento" [style.width.%]="largura()"></div>
    </div>
  `,
  styles: `
    :host {
      display: grid;
      gap: 8px;
      list-style: none;
    }

    .linha {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-start;
      justify-content: space-between;
      gap: 4px 12px;
      font-size: 14px;
    }

    .nome {
      flex: 1 1 7rem;
      min-width: 0;
      overflow-wrap: anywhere;
    }

    .numeros {
      display: flex;
      align-items: baseline;
      gap: 8px;
      margin-left: auto;
      white-space: nowrap;
    }

    .percentual {
      color: var(--cor-apoio);
      font-size: 12px;
    }

    .valor {
      font-weight: 500;
    }

    .barra {
      height: 6px;
      overflow: hidden;
      border-radius: 3px;
      background: var(--cor-fio);
    }

    /* Uma categoria muito pequena chega como 0 e ainda tem gasto. */
    .preenchimento {
      min-width: 6px;
      height: 100%;
      border-radius: 3px;
      background: var(--cor-destaque);
    }
  `,
})
export class BarraDeCategoria {
  readonly nome = input.required<string>();
  readonly percentual = input.required<number>();
  readonly valor = input.required<string>();
  readonly largura = input.required<number>();
}
