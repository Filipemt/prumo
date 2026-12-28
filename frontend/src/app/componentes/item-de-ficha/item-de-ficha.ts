import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icone } from '../icone/icone';

/** Componente "Item de ficha" do design, o link inteiro. */
@Component({
  selector: 'app-item-de-ficha',
  imports: [Icone, RouterLink],
  templateUrl: './item-de-ficha.html',
  styleUrl: './item-de-ficha.css',
})
export class ItemDeFicha {
  readonly rota = input.required<unknown[]>();
  readonly nome = input.required<string>();
  readonly descricao = input<string | null>(null);
  readonly quantidade = input.required<string>();
  readonly dias = input.required<string>();
}
