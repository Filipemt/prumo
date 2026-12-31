import { NomeDoIcone } from '@componentes/icone/icone';
import { AreasLigadas, CHAVES_DE_AREA, ChaveDeArea } from '@nucleo/sessao/usuario';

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

/** O que cada área opcional guarda, como aparece nas telas de escolha e de preferências. */
export const DESCRICAO_DAS_AREAS: Record<ChaveDeArea, string> = {
  financas: 'Saldo, gastos, receitas e investimentos.',
  treino: 'Fichas, treino do dia e carga.',
  tarefas: 'Tarefas do dia, diárias e com prazo.',
  agenda: 'Eventos do Google Agenda.',
};

/** As áreas que a pessoa liga e desliga, na ordem do menu. Hoje fica de fora: é fixa. */
export const AREAS_OPCIONAIS: readonly (Area & { chave: ChaveDeArea })[] = CHAVES_DE_AREA.map(
  (chave) => ({ chave, ...AREAS[chave] }),
);

/** Hoje, que nunca some, e as áreas ligadas, na ordem do menu. */
export function areasVisiveis(ligadas: AreasLigadas): Area[] {
  return [AREAS.hoje, ...AREAS_OPCIONAIS.filter(({ chave }) => ligadas[chave])];
}
