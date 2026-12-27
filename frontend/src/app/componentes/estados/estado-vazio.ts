import { Component, input } from '@angular/core';
import { Estado } from './estado';
import { Icone, NomeDoIcone } from '../botoes/icone';

/** Componente "Estado vazio" do design. A dica entra quando uma tela precisar dela. */
@Component({
  selector: 'app-estado-vazio',
  imports: [Icone],
  templateUrl: './estado.html',
  styleUrl: './estado.css',
  styles: `
    .selo {
      background: var(--cor-destaque-suave);
      color: var(--cor-destaque);
    }
  `,
})
export class EstadoVazio extends Estado {
  readonly icone = input.required<NomeDoIcone>();
}
