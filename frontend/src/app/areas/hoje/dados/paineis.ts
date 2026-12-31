import { WritableSignal } from '@angular/core';
import { NomeDoIcone } from '@componentes/icone/icone';
import type { ChaveDeArea } from '@nucleo/sessao/usuario';
import type { EstadoDoPainel } from '../componentes/conteudo-do-painel/conteudo-do-painel';

export interface PainelDeHoje {
  area: 'agenda' | 'tarefas' | 'treino' | 'dinheiro';
  titulo: string;
  icone: NomeDoIcone;
  /** A área que liga o painel: sem ela, o painel não aparece. */
  chave: ChaveDeArea;
}

/** Cada área liga a própria carga escrevendo no `estado`. */
export interface PainelNaTela extends PainelDeHoje {
  estado: WritableSignal<EstadoDoPainel>;
}

export const PAINEIS: PainelDeHoje[] = [
  { area: 'agenda', titulo: 'Agenda', icone: 'agenda', chave: 'agenda' },
  { area: 'tarefas', titulo: 'Tarefas', icone: 'tarefas', chave: 'tarefas' },
  { area: 'treino', titulo: 'Treino de hoje', icone: 'treino', chave: 'treino' },
  { area: 'dinheiro', titulo: 'Dinheiro', icone: 'financas', chave: 'financas' },
];
