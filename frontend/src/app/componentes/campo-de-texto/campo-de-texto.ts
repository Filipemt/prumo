import { Component, input } from '@angular/core';
import { Campo } from '../campo/campo';
import { MolduraDoCampo } from '../moldura-do-campo/moldura-do-campo';

/**
 * Componente "Campo de texto" do design. Com `multilinha`, a caixa cresce para o texto inteiro
 * ficar visível; o Enter continua enviando o formulário. Serve também para a data.
 */
@Component({
  selector: 'app-campo-de-texto',
  imports: [MolduraDoCampo],
  templateUrl: './campo-de-texto.html',
  styleUrls: ['../campo/campo.css', './campo-de-texto.css'],
})
export class CampoDeTexto extends Campo {
  readonly tipo = input<'text' | 'date'>('text');
  readonly multilinha = input(false);
  readonly primeiraData = input<string>();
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
