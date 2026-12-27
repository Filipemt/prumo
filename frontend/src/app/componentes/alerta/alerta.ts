import { Component, computed, input } from '@angular/core';
import { Icone } from '../icone/icone';

/** O que aconteceu e, se houver, o que fazer. */
export interface Aviso {
  titulo: string;
  texto?: string;
}

/**
 * Componente "Alerta" do design: a mensagem de uma falha, junto do que a provocou. O conteúdo
 * projetado (um botão, por exemplo) vem depois das duas partes.
 */
@Component({
  selector: 'app-alerta',
  imports: [Icone],
  host: { role: 'alert' },
  templateUrl: './alerta.html',
  styleUrl: './alerta.css',
})
export class Alerta {
  /** Um texto, ou uma lista quando o aviso junta falhas. */
  readonly titulo = input.required<string | readonly string[]>();
  readonly texto = input<string>();

  protected readonly lista = computed(() => {
    const titulo = this.titulo();
    return typeof titulo === 'string' ? null : titulo;
  });
}
