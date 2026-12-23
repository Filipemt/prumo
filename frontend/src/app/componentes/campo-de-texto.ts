import { Component, input } from '@angular/core';
import { Campo } from './campo';
import { MolduraDoCampo } from './moldura-do-campo';

/**
 * Componente "Campo de texto" do design. Com `multilinha`, a caixa cresce para o texto inteiro
 * ficar visível; o Enter continua enviando o formulário. Serve também para a data.
 */
@Component({
  selector: 'app-campo-de-texto',
  imports: [MolduraDoCampo],
  templateUrl: './campo-de-texto.html',
  styleUrl: './campo.css',
  styles: `
    /* A cópia invisível do texto dá a altura; o campo ocupa a mesma célula. */
    .cresce {
      display: grid;
      flex: 1;
      min-width: 0;
      padding-block: 12px;
    }

    .cresce::after,
    textarea {
      grid-area: 1 / 1;
      font-size: 14px;
      line-height: 1.4;
      overflow-wrap: anywhere;
      white-space: pre-wrap;
    }

    .cresce::after {
      content: attr(data-valor) ' ';
      visibility: hidden;
    }

    textarea {
      min-height: 0;
      padding: 0;
      overflow: hidden;
      resize: none;
    }
  `,
})
export class CampoDeTexto extends Campo {
  readonly tipo = input<'text' | 'date'>('text');
  readonly multilinha = input(false);
  readonly maximoDeCaracteres = input<number>();
  readonly ultimaData = input<string>();

  protected digitar(evento: Event): void {
    const controle = evento.target as HTMLInputElement | HTMLTextAreaElement;
    this.valor.set(controle.value.replace(/[\r\n]+/g, ' '));
  }

  protected enviar(evento: Event): void {
    evento.preventDefault();
    (evento.target as HTMLTextAreaElement).form?.requestSubmit();
  }
}
