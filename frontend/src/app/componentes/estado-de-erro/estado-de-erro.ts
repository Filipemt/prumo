import { Component, signal } from '@angular/core';
import { Estado } from '../estado/estado';
import { Icone, NomeDoIcone } from '../icone/icone';

/** Componente "Estado de erro" do design. É o único que se anuncia como alerta. */
@Component({
  selector: 'app-estado-de-erro',
  imports: [Icone],
  host: { role: 'alert' },
  templateUrl: '../estado/estado.html',
  styleUrls: ['../estado/estado.css', './estado-de-erro.css'],
})
export class EstadoDeErro extends Estado {
  readonly icone = signal<NomeDoIcone>('erro').asReadonly();
}
