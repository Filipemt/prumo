import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, input, output } from '@angular/core';
import { Botao } from '@componentes/botoes/botao';
import { CabecalhoDoPainel } from '@componentes/paineis/cabecalho-do-painel';
import { Link } from '@componentes/botoes/link';
import { Painel } from '@componentes/paineis/painel';
import { ValorEmDinheiro } from '@componentes/valores/valor-em-dinheiro';
import { nomeDoMes } from '@nucleo/formato/datas';
import { emReais } from '@nucleo/formato/dinheiro';
import { TELA_LARGA } from '@nucleo/tela-larga/tela-larga';
import { TipoDeAjuste } from '../dados/lancamentos-api';
import { Resumo } from '../dados/resumo';

/** Saldo, saldo investido e gasto do mês: três painéis no computador, um só no celular. */
@Component({
  selector: 'app-resumo-do-mes',
  imports: [Botao, CabecalhoDoPainel, Link, NgTemplateOutlet, Painel, ValorEmDinheiro],
  templateUrl: './resumo-do-mes.html',
  styleUrl: './resumo-do-mes.css',
})
export class ResumoDoMes {
  readonly resumo = input.required<Resumo>();
  /** Leva o botão tocado, para o foco voltar a ele. */
  readonly lancar = output<HTMLElement>();
  readonly ajustar = output<{ tipo: TipoDeAjuste; origem: HTMLElement }>();
  protected readonly larga = inject(TELA_LARGA);

  /** O ajuste vale para hoje: só no mês atual. */
  protected readonly ajustavel = computed(() => this.resumo().mes === this.resumo().mesAtual);

  protected readonly mes = computed(() => nomeDoMes(this.resumo().mes));

  protected readonly investido = computed(() => {
    const valor = this.resumo().investidoNoMes;
    if (valor === 0) {
      return 'Nada aplicado no mês';
    }
    return `${valor < 0 ? '−' : '+'} ${emReais(Math.abs(valor))} no mês`;
  });

  protected readonly hoje = computed(() => {
    const hoje = this.resumo().hoje;
    return hoje ? `Hoje: ${emReais(hoje.gasto)}` : '';
  });
}
