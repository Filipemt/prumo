import { Component, input, output } from '@angular/core';
import { BotaoIcone } from '../botao-icone/botao-icone';

/** Componente "Troca de mês" do design: os dois "Botão ícone" de voltar e avançar. */
@Component({
  selector: 'app-troca-de-mes',
  imports: [BotaoIcone],
  host: { role: 'group', '[attr.aria-label]': 'rotulo()' },
  templateUrl: './troca-de-mes.html',
  styleUrl: './troca-de-mes.css',
})
export class TrocaDeMes {
  /** A Agenda troca também de dia e de semana. */
  readonly rotulo = input('Trocar de mês');
  readonly rotuloAnterior = input('Mês anterior');
  readonly rotuloProximo = input('Próximo mês');
  readonly podeVoltar = input.required<boolean>();
  readonly podeAvancar = input.required<boolean>();
  readonly anterior = output();
  readonly proximo = output();
}
