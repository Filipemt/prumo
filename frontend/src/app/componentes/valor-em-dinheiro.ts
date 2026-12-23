import { Component, computed, input } from '@angular/core';
import { partesDoSaldo } from '../financas/dinheiro';
import { larguraEmEm } from './largura-do-numero';

/** Componente "Valor em dinheiro" do design. Variante é o "Tamanho"; só o M é usado. */
@Component({
  selector: 'app-valor-em-dinheiro',
  host: {
    '[style.--largura]': 'largura()',
    '[style.--fixo]': "partes().negativo ? '30px' : '26px'",
  },
  template: `
    <p>
      @if (partes().negativo) {
        <span class="sinal">−</span>
      }
      <span class="moeda">R$</span>
      <span class="numero"
        ><span>{{ partes().inteiro }}</span
        ><span class="centavos">{{ partes().centavos }}</span></span
      >
    </p>
  `,
  styles: `
    :host {
      display: block;
      container-type: inline-size;
    }

    p {
      display: flex;
      align-items: baseline;
      gap: 0.25em;
      font-size: 16px;
      font-weight: 500;
      white-space: nowrap;
    }

    .sinal,
    .numero {
      /* Encolhe os valores longos para caberem numa linha só, sem cortar. */
      font-size: min(32px, calc((100cqi - var(--fixo)) / var(--largura)));
      font-weight: 300;
      letter-spacing: -0.03em;
    }

    .centavos {
      color: var(--cor-fraca);
    }
  `,
})
export class ValorEmDinheiro {
  readonly valor = input.required<number>();
  readonly tamanho = input<'M'>('M');
  protected readonly partes = computed(() => partesDoSaldo(this.valor()));
  /** O que encolhe junto: o número e, se houver, o sinal. */
  protected readonly largura = computed(() => {
    const { negativo, inteiro, centavos } = this.partes();
    return larguraEmEm(`${negativo ? '−' : ''}${inteiro}${centavos}`);
  });
}
