import { Component, computed, input, output } from '@angular/core';
import { Alerta, Aviso } from '@componentes/alerta/alerta';
import { Botao } from '@componentes/botao/botao';
import { CabecalhoDoPainel } from '@componentes/cabecalho-do-painel/cabecalho-do-painel';
import { Link } from '@componentes/link/link';
import { Painel } from '@componentes/painel/painel';
import { diaDaSemana } from '@nucleo/formato/datas';
import type { FichaDeHoje } from '../../dados/sessao-de-treino';
import { quantidadeDeExercicios } from '../../dados/textos';

/** O painel "Ficha de hoje", antes de iniciar. */
@Component({
  selector: 'app-painel-da-ficha',
  imports: [Alerta, Botao, CabecalhoDoPainel, Link, Painel],
  templateUrl: './painel-da-ficha.html',
  styleUrl: './painel-da-ficha.css',
})
export class PainelDaFicha {
  readonly ficha = input.required<FichaDeHoje>();
  readonly dia = input.required<string>();
  /** No computador o botão de iniciar fica no cabeçalho da tela. */
  readonly comBotao = input(true);
  readonly iniciando = input(false);
  readonly aviso = input<Aviso | null>(null);
  readonly iniciar = output<void>();
  readonly trocar = output<HTMLElement>();

  protected readonly nomeDoDia = computed(() => diaDaSemana(this.dia()).toLowerCase());
  protected readonly quantidade = computed(() =>
    quantidadeDeExercicios(this.ficha().exercicios.length),
  );
}
