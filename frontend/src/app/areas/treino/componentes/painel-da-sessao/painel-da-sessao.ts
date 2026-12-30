import { Component, DestroyRef, computed, inject, input, output, signal } from '@angular/core';
import { Alerta, Aviso } from '@componentes/alerta/alerta';
import { BarraDeProgresso } from '@componentes/barra-de-progresso/barra-de-progresso';
import { Botao } from '@componentes/botao/botao';
import { CabecalhoDoPainel } from '@componentes/cabecalho-do-painel/cabecalho-do-painel';
import { Cronometro } from '@componentes/cronometro/cronometro';
import { Painel } from '@componentes/painel/painel';
import { FUSO } from '@nucleo/formato/fuso';
import { RELOGIO } from '@nucleo/formato/relogio';
import { horaDe, tempoDecorrido } from '../../dados/tempo';

/** O painel "Sessão", com o treino em andamento. */
@Component({
  selector: 'app-painel-da-sessao',
  imports: [Alerta, BarraDeProgresso, Botao, CabecalhoDoPainel, Cronometro, Painel],
  templateUrl: './painel-da-sessao.html',
  styleUrl: './painel-da-sessao.css',
})
export class PainelDaSessao {
  readonly inicio = input.required<string>();
  readonly feitos = input.required<number>();
  readonly total = input.required<number>();
  /** No computador o botão de concluir fica no cabeçalho da tela. */
  readonly comBotao = input(true);
  readonly concluindo = input(false);
  readonly aviso = input<Aviso | null>(null);
  readonly concluir = output<void>();
  readonly descartar = output<HTMLElement>();

  private readonly relogio = inject(RELOGIO);
  private readonly fuso = inject(FUSO);
  private readonly agora = signal(this.relogio());
  protected readonly iniciado = computed(() => `Iniciado às ${horaDe(this.inicio(), this.fuso())}`);
  protected readonly decorrido = computed(() => tempoDecorrido(this.inicio(), this.agora()));

  constructor() {
    const relogio = setInterval(() => this.agora.set(this.relogio()), 1000);
    inject(DestroyRef).onDestroy(() => clearInterval(relogio));
  }
}
