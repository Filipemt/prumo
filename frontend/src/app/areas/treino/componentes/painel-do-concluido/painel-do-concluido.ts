import { Component, computed, inject, input, output } from '@angular/core';
import { Alerta, Aviso } from '@componentes/alerta/alerta';
import { BarraDeProgresso } from '@componentes/barra-de-progresso/barra-de-progresso';
import { Botao } from '@componentes/botao/botao';
import { CabecalhoDoPainel } from '@componentes/cabecalho-do-painel/cabecalho-do-painel';
import { Cronometro } from '@componentes/cronometro/cronometro';
import { Painel } from '@componentes/painel/painel';
import { FUSO } from '@nucleo/formato/fuso';
import type { Treino } from '../../dados/sessao-de-treino';
import { duracaoPorExtenso, horaDe } from '../../dados/tempo';

/** O painel "Treino concluído", no resumo e na correção. */
@Component({
  selector: 'app-painel-do-concluido',
  imports: [Alerta, BarraDeProgresso, Botao, CabecalhoDoPainel, Cronometro, Painel],
  templateUrl: './painel-do-concluido.html',
  styleUrl: './painel-do-concluido.css',
})
export class PainelDoConcluido {
  readonly treino = input.required<Treino>();
  readonly feitos = input.required<number>();
  readonly corrigindo = input.required<boolean>();
  readonly salvando = input(false);
  readonly aviso = input<Aviso | null>(null);
  readonly corrigir = output<void>();
  readonly pronto = output<void>();
  readonly treinarDeNovo = output<HTMLElement>();

  private readonly fuso = inject(FUSO);

  protected readonly horario = computed(() => {
    const { inicio, fim } = this.treino();
    return `${horaDe(inicio, this.fuso())} – ${horaDe(fim!, this.fuso())}`;
  });
  protected readonly duracao = computed(() =>
    duracaoPorExtenso(this.treino().duracaoSegundos ?? 0),
  );
}
