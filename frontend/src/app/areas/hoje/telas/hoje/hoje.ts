import { Component, inject, signal } from '@angular/core';
import { CabecalhoDeTela } from '@componentes/cabecalho-de-tela/cabecalho-de-tela';
import { CabecalhoDoPainel } from '@componentes/cabecalho-do-painel/cabecalho-do-painel';
import { Painel } from '@componentes/painel/painel';
import {
  ConteudoDoPainel,
  EstadoDoPainel,
} from '../../componentes/conteudo-do-painel/conteudo-do-painel';
import { dataPorExtenso, saudacao } from './data-e-saudacao';
import { PainelDinheiro } from '../../componentes/painel-dinheiro/painel-dinheiro';
import { PAINEIS, PainelNaTela } from '../../dados/paineis';
import { RELOGIO } from '@nucleo/formato/relogio';

/** Tela inicial: o dia em um só lugar. Cada área liga o próprio painel quando for entregue. */
@Component({
  selector: 'app-hoje',
  imports: [CabecalhoDeTela, CabecalhoDoPainel, ConteudoDoPainel, Painel, PainelDinheiro],
  templateUrl: './hoje.html',
  styleUrl: './hoje.css',
})
export class Hoje {
  private readonly agora = inject(RELOGIO)();
  protected readonly data = dataPorExtenso(this.agora);
  protected readonly titulo = `${saudacao(this.agora)}.`;
  protected readonly paineis: PainelNaTela[] = PAINEIS.map((painel) => ({
    ...painel,
    estado: signal<EstadoDoPainel>('em-breve'),
  }));
}
