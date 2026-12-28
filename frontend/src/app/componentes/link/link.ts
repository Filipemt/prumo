import { Component, input } from '@angular/core';
import { Icone, NomeDoIcone } from '../icone/icone';

/**
 * Componente "Link" do design, sobre o próprio link ou botão. Variante é a posição do "Ícone".
 */
@Component({
  selector: 'a[appLink], button[appLink]',
  imports: [Icone],
  host: { '[class.inicio]': "icone() === 'inicio'" },
  templateUrl: './link.html',
  styleUrl: './link.css',
})
export class Link {
  readonly icone = input<'inicio' | 'fim' | 'nenhum'>('fim');
  readonly nome = input<NomeDoIcone>('seta');
}
