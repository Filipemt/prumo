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
  templateUrl: './campo-de-selecao.html',
  styleUrls: ['../campo/campo.css', './campo-de-selecao.css'],
})
export class CampoDeSelecao extends Campo {
  readonly opcoes = input.required<Opcao[]>();
  /** Texto da opção vazia; sem ele, não há como ficar sem escolha. */
  readonly semEscolha = input('');

  protected escolher(evento: Event): void {
    this.valor.set((evento.target as HTMLSelectElement).value);
  }
}
