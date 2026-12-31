import { Component, input, output } from '@angular/core';
import { Icone, NomeDoIcone } from '@componentes/icone/icone';
import { Interruptor } from '@componentes/interruptor/interruptor';

/** Linha de uma área nas preferências, com o interruptor que a liga e desliga. */
@Component({
  selector: 'app-linha-de-area',
  imports: [Icone, Interruptor],
  templateUrl: './linha-de-area.html',
  styleUrl: './linha-de-area.css',
})
export class LinhaDeArea {
  readonly icone = input.required<NomeDoIcone>();
  readonly titulo = input.required<string>();
  readonly descricao = input.required<string>();
  readonly ligada = input(true);
  /** Enquanto uma gravação está em andamento, o interruptor não muda. */
  readonly bloqueada = input(false);
  readonly alterar = output<boolean>();

  protected mudou(evento: Event): void {
    const campo = evento.target as HTMLInputElement;
    if (this.bloqueada()) {
      campo.checked = this.ligada();
      return;
    }
    this.alterar.emit(campo.checked);
  }
}
