import { Component, computed, input } from '@angular/core';
import { Icone } from '../botoes/icone';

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
  template: `
    <app-icone nome="erro" />
    <div>
      <div class="partes">
        @if (lista(); as linhas) {
          <ul class="titulo">
            @for (linha of linhas; track $index) {
              <li>{{ linha }}</li>
            }
          </ul>
        } @else {
          <p class="titulo">{{ titulo() }}</p>
        }
        @if (texto()) {
          <p class="texto">{{ texto() }}</p>
        }
      </div>
      <ng-content />
    </div>
  `,
  styles: `
    :host {
      display: flex;
      align-items: flex-start;
      gap: 10px;
      padding: 12px 14px;
      border-radius: 12px;
      background: var(--cor-alerta-fundo);
      font-size: 13px;
      line-height: 1.4;
      overflow-wrap: anywhere;
    }

    app-icone {
      flex: none;
      width: 16px;
      height: 16px;
      margin-top: 1px;
      color: var(--cor-perigo);
    }

    .partes {
      display: grid;
      gap: 2px;
    }

    .titulo {
      color: var(--cor-perigo);
      font-weight: 600;
      line-height: 1.35;
      list-style: none;
    }

    .texto {
      color: var(--cor-apoio);
    }
  `,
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
