import { Component, input, output } from '@angular/core';
import { BotaoIcone } from '../botao-icone/botao-icone';

/** Componente "Troca de mês" do design: os dois "Botão ícone" de voltar e avançar. */
@Component({
  selector: 'app-troca-de-mes',
  imports: [BotaoIcone],
  host: { role: 'group', 'aria-label': 'Trocar de mês' },
  templateUrl: './troca-de-mes.html',
  styleUrl: './troca-de-mes.css',
})
export class TrocaDeMes {
  readonly podeVoltar = input.required<boolean>();
  readonly podeAvancar = input.required<boolean>();
  readonly anterior = output();
  readonly proximo = output();
}
