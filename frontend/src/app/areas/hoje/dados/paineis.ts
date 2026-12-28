import { WritableSignal } from '@angular/core';
import { NomeDoIcone } from '@componentes/icone/icone';
import type { EstadoDoPainel } from '../componentes/conteudo-do-painel/conteudo-do-painel';

export interface PainelDeHoje {
  area: 'agenda' | 'tarefas' | 'treino' | 'dinheiro';
  titulo: string;
  icone: NomeDoIcone;
}

/** Cada área liga a própria carga escrevendo no `estado`. */
export interface PainelNaTela extends PainelDeHoje {
  estado: WritableSignal<EstadoDoPainel>;
}

export const PAINEIS: PainelDeHoje[] = [
  { area: 'agenda', titulo: 'Agenda', icone: 'agenda' },
  { area: 'tarefas', titulo: 'Tarefas', icone: 'tarefas' },
  { area: 'treino', titulo: 'Treino de hoje', icone: 'treino' },
  { area: 'dinheiro', titulo: 'Dinheiro', icone: 'financas' },
];
