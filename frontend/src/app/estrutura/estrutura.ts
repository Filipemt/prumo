import { Component, inject } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { Botao } from '@componentes/botao/botao';
import { EstadoDeErro } from '@componentes/estado-de-erro/estado-de-erro';
import { Halo } from '@componentes/halo/halo';
import { AreasDaConta } from '@nucleo/sessao/areas-da-conta';
import { ESCOLHA_DE_AREAS } from '@nucleo/sessao/guardas';
import { guardarRotaPedida, retomarRotaPedida } from '@nucleo/sessao/rota-pedida';
import { Sessao } from '@nucleo/sessao/sessao';
import { BarraInferior } from './barra-inferior/barra-inferior';
import { MenuDaConta } from './menu-da-conta/menu-da-conta';
import { MenuLateral } from './menu-lateral/menu-lateral';

/** Moldura das telas internas: navegação, conta e o estado da consulta da sessão. */
@Component({
  selector: 'app-estrutura',
  imports: [RouterOutlet, Halo, EstadoDeErro, Botao, BarraInferior, MenuDaConta, MenuLateral],
  templateUrl: './estrutura.html',
  styleUrl: './estrutura.css',
})
export class Estrutura {
  protected readonly sessao = inject(Sessao);
  private readonly router = inject(Router);
  private readonly areas = inject(AreasDaConta);

  protected tentarDeNovo(): void {
    this.sessao.verificar().subscribe((estado) => {
      // A guarda não roda de novo aqui, então a rota pedida é tratada neste ponto.
      const url = this.router.url;
      if (estado === 'autenticada') {
        const pedida = retomarRotaPedida(url);
        if (pedida) {
          void this.router.navigateByUrl(pedida);
        } else if (!this.areas.escolhidas()) {
          guardarRotaPedida(url);
          void this.router.navigateByUrl(ESCOLHA_DE_AREAS);
        }
      } else if (estado === 'anonima') {
        // Na raiz pode ser a volta do login: o que estava guardado continua valendo.
        if (url !== '/') {
          guardarRotaPedida(url);
        }
        void this.router.navigateByUrl('/entrar');
      }
    });
  }
}
