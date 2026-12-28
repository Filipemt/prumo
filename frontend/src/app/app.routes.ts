import { Routes } from '@angular/router';
import { AREAS } from '@estrutura/areas';
import { exigeSessao, revalidaSessao, somenteSemSessao } from '@nucleo/sessao/guardas';

const paginaProvisoria = () =>
  import('@estrutura/pagina-provisoria/pagina-provisoria').then((m) => m.PaginaProvisoria);
const hoje = () => import('@areas/hoje/telas/hoje/hoje').then((m) => m.Hoje);
const financas = () => import('@areas/financas/telas/financas/financas').then((m) => m.Financas);

const treino = () => import('@areas/treino/telas/treino/treino').then((m) => m.Treino);
const editarFicha = () =>
  import('@areas/treino/telas/editar-ficha/editar-ficha').then((m) => m.EditarFicha);
const tarefas = () => import('@areas/tarefas/telas/tarefas/tarefas').then((m) => m.Tarefas);

const agenda = () => import('@areas/agenda/telas/agenda/agenda').then((m) => m.Agenda);

type Tela = typeof hoje | typeof financas | typeof tarefas | typeof agenda | typeof treino;

/** Áreas já construídas; as outras mostram a página provisória. */
const TELAS: Record<string, Tela> = {
  [AREAS.hoje.caminho]: hoje,
  [AREAS.financas.caminho]: financas,
  [AREAS.tarefas.caminho]: tarefas,
  [AREAS.agenda.caminho]: agenda,
  [AREAS.treino.caminho]: treino,
};

export const routes: Routes = [
  {
    path: 'entrar',
    title: 'Prumo',
    canActivate: [somenteSemSessao],
    loadComponent: () => import('@areas/entrar/telas/entrar/entrar').then((m) => m.Entrar),
  },
  {
    path: '',
    canActivate: [exigeSessao],
    canActivateChild: [revalidaSessao],
    loadComponent: () => import('@estrutura/estrutura').then((m) => m.Estrutura),
    // Cada área ganha o próprio componente, carregado sob demanda, na história dela.
    children: [
      ...Object.values(AREAS).map(({ caminho, titulo }) => ({
        path: caminho,
        pathMatch: 'full' as const,
        title: `${titulo} · Prumo`,
        data: { titulo },
        loadComponent: TELAS[caminho] ?? paginaProvisoria,
      })),
      {
        path: `${AREAS.financas.caminho}/lancamentos`,
        title: `${AREAS.financas.titulo} · Prumo`,
        loadComponent: () =>
          import('@areas/financas/telas/lancamentos-do-mes/lancamentos-do-mes').then(
            (m) => m.LancamentosDoMes,
          ),
      },
      {
        path: `${AREAS.tarefas.caminho}/historico`,
        title: `${AREAS.tarefas.titulo} · Prumo`,
        loadComponent: () =>
          import('@areas/tarefas/telas/historico-de-tarefas/historico-de-tarefas').then(
            (m) => m.HistoricoDeTarefas,
          ),
      },
      {
        path: `${AREAS.treino.caminho}/fichas`,
        title: `${AREAS.treino.titulo} · Prumo`,
        loadComponent: () => import('@areas/treino/telas/fichas/fichas').then((m) => m.Fichas),
      },
      {
        path: `${AREAS.treino.caminho}/historico`,
        title: `${AREAS.treino.titulo} · Prumo`,
        loadComponent: () =>
          import('@areas/treino/telas/historico-de-treino/historico-de-treino').then(
            (m) => m.HistoricoDeTreino,
          ),
      },
      // Antes de `:id`, que aceitaria "nova".
      {
        path: `${AREAS.treino.caminho}/fichas/nova`,
        title: `${AREAS.treino.titulo} · Prumo`,
        loadComponent: editarFicha,
      },
      {
        path: `${AREAS.treino.caminho}/fichas/:id`,
        title: `${AREAS.treino.titulo} · Prumo`,
        loadComponent: editarFicha,
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
