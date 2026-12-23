import { NomeDoIcone } from '../componentes/icone';
import { AREAS } from '../estrutura/areas';

export interface PainelDeHoje {
  area: 'agenda' | 'tarefas' | 'treino' | 'dinheiro';
  titulo: string;
  icone: NomeDoIcone;
  /** Só Tarefas: no celular ela não está na barra inferior e é acessada pelo painel. */
  acesso?: { rota: string; rotulo: string };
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
