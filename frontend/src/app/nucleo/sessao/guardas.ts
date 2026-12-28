import { inject } from '@angular/core';
import { CanActivateChildFn, CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';
import { guardarRotaPedida, retomarRotaPedida } from './rota-pedida';
import { Sessao } from './sessao';

export const exigeSessao: CanActivateFn = (_rota, { url }) => {
  const router = inject(Router);
  return inject(Sessao)
    .verificar()
    .pipe(
      map((estado) => {
        if (estado === 'anonima') {
          guardarRotaPedida(url);
          return router.parseUrl('/entrar');
        }
        if (estado === 'autenticada') {
          const pedida = retomarRotaPedida(url);
          return pedida ? router.parseUrl(pedida) : true;
        }
        return true;
      }),
    );
};

/** Ao trocar de área, confere se a sessão não expirou. A primeira carga já acabou de conferir. */
export const revalidaSessao: CanActivateChildFn = () => {
  const sessao = inject(Sessao);
  if (inject(Router).navigated && sessao.estado() === 'autenticada') {
    sessao.revalidar();
  }
  return true;
};

export const somenteSemSessao: CanActivateFn = () => {
  const router = inject(Router);
  return inject(Sessao)
    .verificar()
    .pipe(map((estado) => (estado === 'autenticada' ? router.parseUrl('/') : true)));
};
