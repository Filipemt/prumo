import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AREAS } from '../areas';
import { ItemDoMenu } from '@componentes/item-do-menu/item-do-menu';
import { Marca } from '@componentes/marca/marca';
import { MenuDaConta } from '../menu-da-conta/menu-da-conta';

/** Navegação do computador, com a conta no rodapé. */
@Component({
  selector: 'app-menu-lateral',
  imports: [RouterLink, RouterLinkActive, ItemDoMenu, Marca, MenuDaConta],
  templateUrl: './menu-lateral.html',
  styleUrl: './menu-lateral.css',
})
export class MenuLateral {
  protected readonly areas = Object.values(AREAS);
}
