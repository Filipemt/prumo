import { Routes } from '@angular/router';
import { AREAS } from './estrutura/areas';
import { exigeSessao, revalidaSessao, somenteSemSessao } from './sessao/guardas';

const paginaProvisoria = () =>
  import('./paginas/pagina-provisoria').then((m) => m.PaginaProvisoria);
const hoje = () => import('./hoje/hoje').then((m) => m.Hoje);

export const routes: Routes = [
  {
    path: 'entrar',
    title: 'Prumo',
    canActivate: [somenteSemSessao],
    loadComponent: () => import('./entrar/entrar').then((m) => m.Entrar),
  },
  {
    path: '',
    canActivate: [exigeSessao],
    canActivateChild: [revalidaSessao],
    loadComponent: () => import('./estrutura/estrutura').then((m) => m.Estrutura),
    // Cada área ganha o próprio componente, carregado sob demanda, na história dela.
    children: Object.values(AREAS).map(({ caminho, titulo }) => ({
      path: caminho,
      pathMatch: 'full',
      title: `${titulo} · Prumo`,
      data: { titulo },
      loadComponent: caminho === AREAS.hoje.caminho ? hoje : paginaProvisoria,
    })),
  },
  { path: '**', redirectTo: '' },
];
