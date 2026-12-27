import { Component, input } from '@angular/core';
import { Estado } from '../estado/estado';
import { Icone, NomeDoIcone } from '../icone/icone';

/** Componente "Estado vazio" do design. A dica entra quando uma tela precisar dela. */
@Component({
  selector: 'app-estado-vazio',
  imports: [Icone],
  templateUrl: '../estado/estado.html',
  styleUrls: ['../estado/estado.css', './estado-vazio.css'],
})
export class EstadoVazio extends Estado {
  readonly icone = input.required<NomeDoIcone>();
}
