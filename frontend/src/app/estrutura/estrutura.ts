import { Component, inject } from '@angular/core';
import { Router, RouterOutlet } from '@angular/router';
import { Aviso } from '../aviso/aviso';
import { guardarRotaPedida } from '../sessao/rota-pedida';
import { Sessao } from '../sessao/sessao';
import { BarraInferior } from './barra-inferior';
import { MenuDaConta } from './menu-da-conta';
import { MenuLateral } from './menu-lateral';

/** Moldura das telas internas: navegação, conta e o estado da consulta da sessão. */
@Component({
  selector: 'app-estrutura',
  imports: [RouterOutlet, Aviso, BarraInferior, MenuDaConta, MenuLateral],
  templateUrl: './estrutura.html',
  styleUrl: './estrutura.css',
})
export class Estrutura {
  protected readonly sessao = inject(Sessao);
  private readonly router = inject(Router);

  protected tentarDeNovo(): void {
    this.sessao.verificar().subscribe((estado) => {
      if (estado === 'anonima') {
        guardarRotaPedida(this.router.url);
        void this.router.navigateByUrl('/entrar');
      }
    });
  }
}
