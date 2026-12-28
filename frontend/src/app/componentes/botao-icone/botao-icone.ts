import { Component, input } from '@angular/core';
import { Icone, NomeDoIcone } from '../icone/icone';

/**
 * Componente "Botão ícone" do design. Variante é o "Estado". Desativado continua focável
 * (`aria-disabled`), para o foco não se perder quando o botão chega ao limite. O desenho tem
 * 36 px; aqui o botão tem 44 px, a área de toque mínima do projeto, como o dono aprovou na tela.
 */
@Component({
  selector: 'button[appBotaoIcone], a[appBotaoIcone]',
  imports: [Icone],
  host: { '[attr.aria-disabled]': 'desativado() || null' },
  templateUrl: './botao-icone.html',
  styleUrl: './botao-icone.css',
})
export class BotaoIcone {
  readonly icone = input.required<NomeDoIcone>();
  readonly desativado = input(false);
}
