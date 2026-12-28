import { Component, computed, input, linkedSignal, output } from '@angular/core';
import { Alerta, Aviso } from '@componentes/alerta/alerta';
import { Botao } from '@componentes/botao/botao';
import { FolhaInferior } from '@componentes/folha-inferior/folha-inferior';
import type { Opcao } from '../../dados/textos';
import { OpcoesDeFicha } from '../opcoes-de-ficha/opcoes-de-ficha';

/** A folha "Treinar de novo" e a de "Trocar ficha": escolher e confirmar. */
@Component({
  selector: 'app-folha-de-escolher-ficha',
  imports: [Alerta, Botao, FolhaInferior, OpcoesDeFicha],
  templateUrl: './folha-de-escolher-ficha.html',
  styleUrl: './folha-de-escolher-ficha.css',
})
export class FolhaDeEscolherFicha {
  readonly titulo = input.required<string>();
  readonly opcoes = input.required<Opcao[]>();
  /** A que começa selecionada; sem ela, a primeira. */
  readonly inicial = input<number | null>(null);
  /** O verbo do botão, seguido do nome da ficha: "Iniciar Treino B". */
  readonly verbo = input.required<string>();
  /** O texto do botão com o pedido em curso. */
  readonly andamento = input.required<string>();
  readonly enviando = input(false);
  /** Uma gravação em curso não se abandona; uma busca, sim. */
  readonly semCancelar = input(false);
  readonly aviso = input<Aviso | null>(null);
  readonly confirmar = output<number>();
  readonly fechar = output<void>();

  protected readonly escolhida = linkedSignal(() => this.inicial() ?? this.opcoes()[0]?.id ?? null);
  protected readonly rotulo = computed(() => {
    const nome = this.opcoes().find((opcao) => opcao.id === this.escolhida())?.nome;
    return this.enviando() ? this.andamento() : `${this.verbo()} ${nome ?? ''}`;
  });
}
