import { Component, WritableSignal, inject, signal } from '@angular/core';
import { CabecalhoDeTela } from '../componentes/cabecalho-de-tela';
import { CabecalhoDoPainel } from '../componentes/cabecalho-do-painel';
import { Painel } from '../componentes/painel';
import { ConteudoDoPainel, EstadoDoPainel } from './conteudo-do-painel';
import { dataPorExtenso, saudacao } from './data-e-saudacao';
import { PAINEIS, PainelDeHoje } from './paineis';
import { RELOGIO } from './relogio';

/** Cada área liga aqui a própria carga: escreve no `estado` e define o `recarregar`. */
export interface PainelNaTela extends PainelDeHoje {
  estado: WritableSignal<EstadoDoPainel>;
  recarregar?: () => void;
}

/** Tela inicial: o dia em um só lugar. Cada área liga o próprio painel quando for entregue. */
@Component({
  selector: 'app-hoje',
  imports: [CabecalhoDeTela, CabecalhoDoPainel, ConteudoDoPainel, Painel],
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
