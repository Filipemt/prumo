import { Component, computed, input } from '@angular/core';
import { Campo } from '../campo/campo';
import { Icone } from '../icone/icone';
import { MolduraDoCampo } from '../moldura-do-campo/moldura-do-campo';

export interface Opcao {
  valor: string;
  rotulo: string;
}

/**
 * Componente "Campo de seleção" do design, sobre o `select` nativo ou, com `tipo="data"`, sobre o
 * campo de data, em que `semEscolha` é o texto mostrado sem data.
 */
@Component({
  selector: 'app-campo-de-selecao',
  imports: [Icone, MolduraDoCampo],
  templateUrl: './campo-de-selecao.html',
  styleUrls: ['../campo/campo.css', './campo-de-selecao.css'],
})
export class CampoDeSelecao extends Campo {
  readonly tipo = input<'lista' | 'data'>('lista');
  readonly opcoes = input<Opcao[]>([]);
  /** Na data, a primeira que o seletor oferece. */
  readonly primeiraData = input<string>();
  /** Texto da opção vazia; sem ele, não há como ficar sem escolha. */
  readonly semEscolha = input('');

  protected readonly dataMostrada = computed(() =>
    this.valor() ? this.valor().split('-').reverse().join('/') : this.semEscolha(),
  );

  protected abrirSeletor(evento: Event): void {
    try {
      (evento.target as HTMLInputElement).showPicker?.();
    } catch {
      // Sem seletor próprio, o campo continua aceitando a data digitada.
    }
  }

  protected escolher(evento: Event): void {
    this.valor.set((evento.target as HTMLSelectElement).value);
  }
}
