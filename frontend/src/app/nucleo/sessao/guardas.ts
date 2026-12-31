import { inject } from '@angular/core';
import { CanActivateChildFn, CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';
import { AreasDaConta } from './areas-da-conta';
import { guardarRotaPedida, retomarRotaPedida } from './rota-pedida';
import { Sessao } from './sessao';
import { ChaveDeArea } from './usuario';

/** Caminho da tela de escolha das áreas. */
export const ESCOLHA_DE_AREAS = '/escolher-areas';

/**
 * Sessão confirmada. Quem ainda não escolheu as áreas passa primeiro pela tela de escolha, com a
 * rota pedida guardada para depois dela. Os guardas de uma rota rodam juntos, por isso a escolha
 * é conferida aqui, depois que a sessão se confirma.
 */
export const exigeSessao: CanActivateFn = (_rota, { url }) => {
  const router = inject(Router);
  const areas = inject(AreasDaConta);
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
          if (pedida) {
            return router.parseUrl(pedida);
          }
          if (!areas.escolhidas()) {
            guardarRotaPedida(url);
            return router.parseUrl(ESCOLHA_DE_AREAS);
          }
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

/** A tela de escolha é só de quem ainda não escolheu. */
export const somenteSemEscolha: CanActivateFn = () => {
  const router = inject(Router);
  const areas = inject(AreasDaConta);
  return inject(Sessao)
    .verificar()
    .pipe(
      map((estado) => {
        if (estado === 'anonima') {
          return router.parseUrl('/entrar');
        }
        return estado === 'autenticada' && areas.escolhidas() ? router.parseUrl('/') : true;
      }),
    );
};

/** Área desligada não abre, nem por endereço digitado: vai para Hoje. */
export function exigeAreaLigada(chave: ChaveDeArea): CanActivateFn {
  return () => inject(AreasDaConta).ligadas()[chave] || inject(Router).parseUrl('/');
}
