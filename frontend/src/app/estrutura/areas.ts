import { NomeDoIcone } from '@componentes/botoes/icone';

export interface Area {
  caminho: string;
  titulo: string;
  icone: NomeDoIcone;
}

export const AREAS = {
  hoje: { caminho: '', titulo: 'Hoje', icone: 'hoje' },
  financas: { caminho: 'financas', titulo: 'Finanças', icone: 'financas' },
  treino: { caminho: 'treino', titulo: 'Treino', icone: 'treino' },
  tarefas: { caminho: 'tarefas', titulo: 'Tarefas', icone: 'tarefas' },
  agenda: { caminho: 'agenda', titulo: 'Agenda', icone: 'agenda' },
} as const satisfies Record<string, Area>;
