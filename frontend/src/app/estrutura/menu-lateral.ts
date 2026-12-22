import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AREAS } from './areas';
import { Icone } from '../componentes/icone';
import { Marca } from '../componentes/marca';
import { MenuDaConta } from './menu-da-conta';

/** Navegação do computador, com a conta no rodapé. */
@Component({
  selector: 'app-menu-lateral',
  imports: [RouterLink, RouterLinkActive, Icone, Marca, MenuDaConta],
  templateUrl: './menu-lateral.html',
  styleUrl: './menu-lateral.css',
})
export class MenuLateral {
  protected readonly areas = Object.values(AREAS);
}
