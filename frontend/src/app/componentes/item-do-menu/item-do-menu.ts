import { Component, input } from '@angular/core';
import { Icone, NomeDoIcone } from '../icone/icone';

/** Componente "Item do menu" do design, sobre o próprio link. */
@Component({
  selector: 'a[appItemDoMenu]',
  imports: [Icone],
  host: { '[class.ativo]': 'ativo()' },
  templateUrl: './item-do-menu.html',
  styleUrl: './item-do-menu.css',
})
export class ItemDoMenu {
  readonly icone = input.required<NomeDoIcone>();
  readonly ativo = input(false);
}
