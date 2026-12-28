import { Component } from '@angular/core';
import { Esqueleto } from '@componentes/esqueleto/esqueleto';
import { Painel } from '@componentes/painel/painel';

/** O esqueleto da agenda, no painel em que as visões aparecem. */
@Component({
  selector: 'app-carregando-agenda',
  imports: [Esqueleto, Painel],
  templateUrl: './carregando-agenda.html',
  styleUrl: './carregando-agenda.css',
})
export class CarregandoAgenda {
  protected readonly linhas = [60, 85, 40, 70, 55, 30];
}
