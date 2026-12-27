import { Component, input } from '@angular/core';
import { Icone, NomeDoIcone } from '../icone/icone';

/** Componente "Aba da barra" do design, sobre o próprio link. */
@Component({
  selector: 'a[appAbaDaBarra]',
  imports: [Icone],
  host: { '[class.ativo]': 'ativo()' },
  templateUrl: './aba-da-barra.html',
  styleUrl: './aba-da-barra.css',
})
export class AbaDaBarra {
  readonly icone = input.required<NomeDoIcone>();
  readonly ativo = input(false);
}
