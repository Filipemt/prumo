import { Component, inject } from '@angular/core';
import { CabecalhoDeTela } from '../componentes/cabecalho-de-tela';
import { CabecalhoDoPainel } from '../componentes/cabecalho-do-painel';
import { Painel } from '../componentes/painel';
import { dataPorExtenso, saudacao } from './data-e-saudacao';
import { PAINEIS } from './paineis';
import { RELOGIO } from './relogio';

/** Tela inicial: o dia em um só lugar. Cada área liga o próprio painel quando for entregue. */
@Component({
  selector: 'app-hoje',
  imports: [CabecalhoDeTela, CabecalhoDoPainel, Painel],
  templateUrl: './hoje.html',
  styleUrl: './hoje.css',
})
export class Hoje {
  private readonly agora = inject(RELOGIO)();
  protected readonly data = dataPorExtenso(this.agora);
  protected readonly titulo = `${saudacao(this.agora)}.`;
  protected readonly paineis = PAINEIS;
}
