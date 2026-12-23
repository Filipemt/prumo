import { Component, input } from '@angular/core';
import { Campo } from './campo';

export interface Opcao {
  valor: string;
  rotulo: string;
}

/** Componente "Campo de seleção" do design, sobre o `select` nativo. */
@Component({
  selector: 'app-campo-de-selecao',
  template: `
    <label class="rotulo" [for]="id">{{ rotulo() }}</label>
    <div class="caixa" [class.invalida]="erro()">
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
    </div>
    @if (erro()) {
      <p class="erro" [id]="idDoErro()">{{ erro() }}</p>
    }
  `,
  styleUrl: './campo.css',
  styles: `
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
