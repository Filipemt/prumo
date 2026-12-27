import { Component, input, output } from '@angular/core';
import { BotaoIcone } from '../botao-icone/botao-icone';

/** Componente "Troca de mês" do design: os dois "Botão ícone" de voltar e avançar. */
@Component({
  selector: 'app-troca-de-mes',
  imports: [BotaoIcone],
  host: { role: 'group', 'aria-label': 'Trocar de mês' },
  template: `
    <button
      appBotaoIcone
      type="button"
      icone="chevron-esquerda"
      aria-label="Mês anterior"
      [desativado]="!podeVoltar()"
      (click)="podeVoltar() && anterior.emit()"
    ></button>
    <button
      appBotaoIcone
      type="button"
      icone="chevron-direita"
      aria-label="Próximo mês"
      [desativado]="!podeAvancar()"
      (click)="podeAvancar() && proximo.emit()"
    ></button>
  `,
  styles: `
    :host {
      display: flex;
      gap: 8px;
    }
  `,
})
export class TrocaDeMes {
  readonly podeVoltar = input.required<boolean>();
  readonly podeAvancar = input.required<boolean>();
  readonly anterior = output();
  readonly proximo = output();
}
