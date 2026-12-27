import { Component } from '@angular/core';
import { CabecalhoDoPainel } from '@componentes/cabecalho-do-painel/cabecalho-do-painel';
import { Esqueleto } from '@componentes/esqueleto/esqueleto';
import { Painel } from '@componentes/painel/painel';

/** O painel da lista com esqueletos no lugar das linhas, como o de "Finanças · Carregando". */
@Component({
  selector: 'app-carregando-lancamentos',
  imports: [CabecalhoDoPainel, Esqueleto, Painel],
  template: `
    <div appPainel tamanho="da-tela">
      <app-cabecalho-do-painel icone="lista" titulo="Lançamentos" idDoTitulo="carregando-lista" />
      <div>
        @for (largura of linhas; track $index) {
          <div class="linha">
            <div class="textos">
              <app-esqueleto [style.width.px]="largura" />
              <app-esqueleto class="detalhe" />
            </div>
            <app-esqueleto class="numero" />
          </div>
        }
      </div>
    </div>
  `,
  styles: `
    :host {
      display: block;
    }

    app-esqueleto {
      max-width: 100%;
      height: 12px;
    }

    .linha {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding-block: 14px;
    }

    .linha:not(:first-child) {
      border-top: 1px solid var(--cor-fio);
    }

    .textos {
      display: grid;
      gap: 8px;
      min-width: 0;
    }

    .detalhe {
      width: 90px;
      height: 10px;
    }

    .numero {
      flex: none;
      width: 60px;
    }
  `,
})
export class CarregandoLancamentos {
  protected readonly linhas = [150, 120, 170, 130, 160, 140];
}
