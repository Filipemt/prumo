import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, input } from '@angular/core';
import { CabecalhoDoPainel } from '../componentes/cabecalho-do-painel';
import { Painel } from '../componentes/painel';
import { ValorEmDinheiro } from '../componentes/valor-em-dinheiro';
import { nomeDoMes } from '../formato/datas';
import { emReais } from '../formato/dinheiro';
import { TELA_LARGA } from '../tela/tela-larga';
import { Resumo } from './resumo';

/** Saldo, saldo investido e gasto do mês: três painéis no computador, um só no celular. */
@Component({
  selector: 'app-resumo-do-mes',
  imports: [CabecalhoDoPainel, NgTemplateOutlet, Painel, ValorEmDinheiro],
  templateUrl: './resumo-do-mes.html',
  styleUrl: './resumo-do-mes.css',
})
export class ResumoDoMes {
  readonly resumo = input.required<Resumo>();
  protected readonly larga = inject(TELA_LARGA);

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
