import { Component, input } from '@angular/core';
import { Campo } from '../campo/campo';
import { Icone } from '../icone/icone';
import { MolduraDoCampo } from '../moldura-do-campo/moldura-do-campo';

export interface Opcao {
  valor: string;
  rotulo: string;
}

/** Componente "Campo de seleção" do design, sobre o `select` nativo. */
@Component({
  selector: 'app-campo-de-selecao',
  imports: [Icone, MolduraDoCampo],
  template: `
    <app-moldura-do-campo [rotulo]="rotulo()" [para]="id" [erro]="erro()">
      <select
        [id]="id"
        [name]="nome()"
        [attr.aria-invalid]="erro() ? 'true' : null"
        [attr.aria-describedby]="idDoErro()"
        [attr.data-foco-inicial]="focoInicial() || null"
        (change)="escolher($event)"
      >
        @if (semEscolha(); as texto) {
          <option value="" [selected]="!valor()">{{ texto }}</option>
        }
        @for (opcao of opcoes(); track opcao.valor) {
          <option [value]="opcao.valor" [selected]="opcao.valor === valor()">
            {{ opcao.rotulo }}
          </option>
        }
      </select>
      <app-icone nome="chevron-baixo" />
    </app-moldura-do-campo>
  `,
  styleUrl: '../campo/campo.css',
  styles: `
    /* A seta é desenhada por cima do fim do campo, que continua recebendo o toque. */
    select {
      appearance: none;
      padding: 0 24px 0 0;
    }

    app-icone {
      flex: none;
      margin-left: -19px;
      color: var(--cor-apoio);
      pointer-events: none;
    }

    select option {
      background: var(--cor-superficie);
    }
  `,
})
export class CampoDeSelecao extends Campo {
  readonly opcoes = input.required<Opcao[]>();
  /** Texto da opção vazia; sem ele, não há como ficar sem escolha. */
  readonly semEscolha = input('');

  protected escolher(evento: Event): void {
    this.valor.set((evento.target as HTMLSelectElement).value);
  }
}
