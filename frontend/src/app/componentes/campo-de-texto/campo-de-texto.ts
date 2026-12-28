import { Component, input } from '@angular/core';
import { Campo } from '../campo/campo';
import { MolduraDoCampo } from '../moldura-do-campo/moldura-do-campo';

/**
 * Componente "Campo de texto" do design. Com `multilinha`, a caixa cresce para o texto inteiro
 * ficar visível; o Enter continua enviando o formulário, a não ser com `quebraDeLinha`. Serve
 * também para a data e o horário.
 */
@Component({
  selector: 'app-campo-de-texto',
  imports: [MolduraDoCampo],
  templateUrl: './campo-de-texto.html',
  styleUrls: ['../campo/campo.css', './campo-de-texto.css'],
})
export class CampoDeTexto extends Campo {
  readonly tipo = input<'text' | 'date' | 'time'>('text');
  readonly multilinha = input(false);
  /** No texto de várias linhas, o Enter quebra a linha em vez de enviar. */
  readonly quebraDeLinha = input(false);
  /** O texto apagado do campo vazio. */
  readonly dica = input<string>();
  readonly primeiraData = input<string>();
  readonly ultimaData = input<string>();

  protected digitar(evento: Event): void {
    const controle = evento.target as HTMLInputElement | HTMLTextAreaElement;
    const { value } = controle;
    this.valor.set(this.quebraDeLinha() ? value : value.replace(/[\r\n]+/g, ' '));
  }

  protected enviar(evento: Event): void {
    if (this.quebraDeLinha()) {
      return;
    }
    evento.preventDefault();
    (evento.target as HTMLTextAreaElement).form?.requestSubmit();
  }
}
