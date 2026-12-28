import { Component, input } from '@angular/core';
import { Icone, NomeDoIcone } from '../icone/icone';

/**
 * Componente "Botão" do design. Variante é o "Tipo". O ícone é opcional.
 */
@Component({
  selector: 'button[appBotao]',
  imports: [Icone],
  host: { '[class]': 'variante()' },
  templateUrl: './botao.html',
  styleUrl: './botao.css',
})
export class Botao {
  readonly variante = input<'primario' | 'secundario' | 'contorno'>('secundario');
  readonly icone = input<NomeDoIcone>();
}
