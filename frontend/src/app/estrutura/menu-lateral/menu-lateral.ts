import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { areasVisiveis } from '../areas';
import { ItemDoMenu } from '@componentes/item-do-menu/item-do-menu';
import { Marca } from '@componentes/marca/marca';
import { AreasDaConta } from '@nucleo/sessao/areas-da-conta';
import { MenuDaConta } from '../menu-da-conta/menu-da-conta';

/** Navegação do computador, com a conta no rodapé. */
@Component({
  selector: 'app-menu-lateral',
  imports: [RouterLink, RouterLinkActive, ItemDoMenu, Marca, MenuDaConta],
  templateUrl: './menu-lateral.html',
  styleUrl: './menu-lateral.css',
})
export class MenuLateral {
  private readonly conta = inject(AreasDaConta);
  protected readonly areas = computed(() => areasVisiveis(this.conta.ligadas()));
}
