import { Component, computed, input } from '@angular/core';
import { partesDoSaldo } from '@nucleo/formato/dinheiro';
import { larguraEmEm } from '../largura-do-numero/largura-do-numero';

/** Componente "Valor em dinheiro" do design. Variante é o "Tamanho". */
@Component({
  selector: 'app-valor-em-dinheiro',
  host: {
    '[style.--largura]': 'largura()',
    '[class]': "'tamanho-' + tamanho().toLowerCase()",
    '[class.negativo]': 'partes().negativo',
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
      --moeda: 16px;
      --numero: 32px;
      /* O "R$" e o espaço depois dele, que não encolhem. */
      --fixo: 26px;

      display: block;
      container-type: inline-size;
    }

    :host(.tamanho-p) {
      --moeda: 12px;
      --numero: 22px;
      --fixo: 20px;
    }

    :host(.tamanho-g) {
      --numero: 36px;
    }

    /* O sinal traz mais um espaço. */
    :host(.negativo) p {
      --espaco-do-sinal: 4px;
    }

    p {
      display: flex;
      align-items: baseline;
      gap: 0.25em;
      font-size: var(--moeda);
      font-weight: 500;
      white-space: nowrap;
    }

    .sinal,
    .numero {
      /* Encolhe os valores longos para caberem numa linha só, sem cortar. */
      font-size: min(
        var(--numero),
        calc((100cqi - var(--fixo) - var(--espaco-do-sinal, 0px)) / var(--largura))
      );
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
  readonly tamanho = input<'P' | 'M' | 'G'>('M');
  protected readonly partes = computed(() => partesDoSaldo(this.valor()));
  /** O que encolhe junto: o número e, se houver, o sinal. */
  protected readonly largura = computed(() => {
    const { negativo, inteiro, centavos } = this.partes();
    return larguraEmEm(`${negativo ? '−' : ''}${inteiro}${centavos}`);
  });
}
