import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { tap } from 'rxjs';
import { guardarRotaPedida } from './rota-pedida';
import { Sessao } from './sessao';

/** Sessão expirada: qualquer chamada que receba 401 leva de volta a Entrar. */
export const encerrarAoReceber401: HttpInterceptorFn = (requisicao, proximo) => {
  const sessao = inject(Sessao);
  const router = inject(Router);
  return proximo(requisicao).pipe(
    tap({
      error: (erro: unknown) => {
        const perdeuSessao =
          erro instanceof HttpErrorResponse &&
          erro.status === 401 &&
          sessao.estado() === 'autenticada';
        if (perdeuSessao) {
          const emAndamento = router.currentNavigation()?.extractedUrl.toString();
          guardarRotaPedida(emAndamento ?? router.url);
          sessao.encerrar();
          void router.navigateByUrl('/entrar');
        }
      },
    }),
  );
};
