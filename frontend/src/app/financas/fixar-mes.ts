import { Location } from '@angular/common';
import { inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationStart, Router } from '@angular/router';
import { filter } from 'rxjs';

/**
 * Ao sair de Finanças para a lista, o mês da tela vai para a entrada do histórico que fica para
 * trás: sem ele, o "voltar" do navegador depois da virada mostraria outro mês. Só em contexto de
 * injeção.
 */
export function fixarMesAoAbrirALista(mes: () => string | undefined): void {
  const router = inject(Router);
  const local = inject(Location);
  router.events
    .pipe(
      filter((evento) => evento instanceof NavigationStart),
      filter(({ url }) => url.startsWith('/financas/lancamentos')),
      takeUntilDestroyed(),
    )
    .subscribe(() => {
      const mesDaTela = mes();
      if (mesDaTela) {
        local.replaceState('/financas', `mes=${mesDaTela}`, local.getState());
      }
    });
}
