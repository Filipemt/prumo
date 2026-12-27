import { Component, computed, input } from '@angular/core';
import { partesDoSaldo } from '@nucleo/formato/dinheiro';
import { larguraEmEm } from './largura-do-numero';

/** Componente "Valor em dinheiro" do design. Variante é o "Tamanho". */
@Component({
  selector: 'app-valor-em-dinheiro',
  host: {
    '[style.--largura]': 'largura()',
    '[class]': "'tamanho-' + tamanho().toLowerCase()",
    '[class.negativo]': 'partes().negativo',
  },
  templateUrl: './valor-em-dinheiro.html',
  styleUrl: './valor-em-dinheiro.css',
})
export class ValorEmDinheiro {
  readonly valor = input.required<number>();
  readonly tamanho = input<'P' | 'M' | 'G'>('M');
  protected readonly partes = computed(() => partesDoSaldo(this.valor()));
  /** O que encolhe junto: o número e, se houver, o sinal. */
  protected readonly largura = computed(() => {
    const { negativo, inteiro, centavos } = this.partes();
    return larguraEmEm(`${negativo ? '−' : ''}${inteiro}${centavos}`);
  });
}
