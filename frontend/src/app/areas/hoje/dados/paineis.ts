import { WritableSignal } from '@angular/core';
import { NomeDoIcone } from '@componentes/icone/icone';
import { AREAS } from '../../../estrutura/areas';
import type { EstadoDoPainel } from '../componentes/conteudo-do-painel/conteudo-do-painel';

export interface PainelDeHoje {
  area: 'agenda' | 'tarefas' | 'treino' | 'dinheiro';
  titulo: string;
  icone: NomeDoIcone;
  /** Só Tarefas: no celular ela não está na barra inferior e é acessada pelo painel. */
  acesso?: { rota: string; rotulo: string };
}

/** Cada área liga a própria carga escrevendo no `estado`. */
export interface PainelNaTela extends PainelDeHoje {
  estado: WritableSignal<EstadoDoPainel>;
}

export const PAINEIS: PainelDeHoje[] = [
  { area: 'agenda', titulo: 'Agenda', icone: 'agenda' },
  {
    area: 'tarefas',
    titulo: 'Tarefas',
    icone: 'tarefas',
    acesso: { rota: `/${AREAS.tarefas.caminho}`, rotulo: 'Ver tarefas' },
  },
  { area: 'treino', titulo: 'Treino de hoje', icone: 'treino' },
  { area: 'dinheiro', titulo: 'Dinheiro', icone: 'financas' },
];
