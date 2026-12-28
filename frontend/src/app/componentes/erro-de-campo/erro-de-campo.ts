import { Component, input } from '@angular/core';

/** Componente "Erro de campo" do design: a mensagem junto do campo recusado. */
@Component({
  selector: 'p[appErroDeCampo]',
  templateUrl: './erro-de-campo.html',
  styleUrl: './erro-de-campo.css',
})
export class ErroDeCampo {
  readonly mensagem = input.required<string>();
}
