import { Component, signal } from '@angular/core';
import { Estado } from '../estado/estado';
import { Icone, NomeDoIcone } from '../icone/icone';

/** Componente "Estado de erro" do design. É o único que se anuncia como alerta. */
@Component({
  selector: 'app-estado-de-erro',
  imports: [Icone],
  host: { role: 'alert' },
  templateUrl: '../estado/estado.html',
  styleUrl: '../estado/estado.css',
  styles: `
    .selo {
      background: var(--cor-perigo-suave);
      color: var(--cor-perigo);
    }
  `,
})
export class EstadoDeErro extends Estado {
  readonly icone = signal<NomeDoIcone>('erro').asReadonly();
}
