import { Component, input, output } from '@angular/core';
import { Checkbox } from '@componentes/checkbox/checkbox';
import { Icone, NomeDoIcone } from '@componentes/icone/icone';

/** Cartão selecionável de uma área, na tela de escolha. O cartão inteiro é o alvo de toque. */
@Component({
  selector: 'app-cartao-de-area',
  imports: [Checkbox, Icone],
  templateUrl: './cartao-de-area.html',
  styleUrl: './cartao-de-area.css',
})
export class CartaoDeArea {
  readonly icone = input.required<NomeDoIcone>();
  readonly titulo = input.required<string>();
  readonly descricao = input.required<string>();
  readonly marcada = input(true);
  readonly bloqueada = input(false);
  readonly alterar = output<boolean>();

  protected mudou(evento: Event): void {
    const campo = evento.target as HTMLInputElement;
    if (this.bloqueada()) {
      campo.checked = this.marcada();
      return;
    }
    this.alterar.emit(campo.checked);
  }
}
