import { Component, input } from '@angular/core';

export type NomeDoIcone =
  | 'hoje'
  | 'financas'
  | 'treino'
  | 'tarefas'
  | 'agenda'
  | 'adicionar'
  | 'seta'
  | 'conta'
  | 'erro'
  | 'tentar-de-novo'
  | 'chevron-esquerda'
  | 'chevron-direita'
  | 'chevron-baixo'
  | 'carteira'
  | 'investimento'
  | 'gasto'
  | 'categorias'
  | 'lista'
  | 'recibo'
  | 'lapis';

/**
 * Traçados do Penpot (caixa de 16 px, traço 1,5). `conta` e `erro` seguem o mesmo estilo: o
 * primeiro não foi desenhado, o segundo vem do componente "Estado de erro".
 */
@Component({
  selector: 'app-icone',
  host: { 'aria-hidden': 'true' },
  template: `
    <svg viewBox="0 0 16 16" focusable="false">
      @switch (nome()) {
        @case ('hoje') {
          <circle cx="8" cy="8" r="6.2" />
          <path d="M8 4.8V8l2 1.4" />
        }
        @case ('financas') {
          <rect x="1.8" y="3.5" width="12.4" height="9" rx="2" />
          <path d="M1.8 6.8h12.4" />
        }
        @case ('treino') {
          <path d="M1.5 8h13M3.5 5.5v5M12.5 5.5v5M5.5 6.5v3M10.5 6.5v3" />
        }
        @case ('tarefas') {
          <circle cx="8" cy="8" r="6.2" />
          <path d="m5.4 8.2 1.8 1.8 3.4-3.6" />
        }
        @case ('agenda') {
          <rect x="2" y="3" width="12" height="11" rx="2" />
          <path d="M5 1.8v2.6M11 1.8v2.6M2 7h12" />
        }
        @case ('adicionar') {
          <path d="M8 2v12M2 8h12" />
        }
        @case ('seta') {
          <path d="M1.5 8h13M10.5 4l4 4-4 4" />
        }
        @case ('conta') {
          <circle cx="8" cy="5.3" r="2.8" />
          <path d="M2.8 14c.6-2.8 2.6-4.2 5.2-4.2s4.6 1.4 5.2 4.2" />
        }
        @case ('tentar-de-novo') {
          <path d="M13 8a5 5 0 1 1-1.5-3.6M13 2.5v3h-3" />
        }
        @case ('chevron-esquerda') {
          <path d="M10 3.5 5.5 8l4.5 4.5" />
        }
        @case ('chevron-direita') {
          <path d="M6 3.5 10.5 8 6 12.5" />
        }
        @case ('chevron-baixo') {
          <path d="M3.5 6 8 10.5 12.5 6" />
        }
        @case ('carteira') {
          <rect x="2" y="4" width="12" height="9" rx="2" />
          <path d="M2 7h12" />
        }
        @case ('investimento') {
          <path d="m2.5 11.5 4-4L9 10l4.5-4.5M10 5.5h3.5V9" />
        }
        @case ('gasto') {
          <path d="M8 2.5v11M11 5H6.75a1.75 1.75 0 0 0 0 3.5h2.5a1.75 1.75 0 0 1 0 3.5H5" />
        }
        @case ('categorias') {
          <path d="M2.5 4h7M2.5 8h11M2.5 12H7" />
        }
        @case ('lista') {
          <path d="M5.5 4h8M5.5 8h8M5.5 12h8M2.5 4h.01M2.5 8h.01M2.5 12h.01" />
        }
        @case ('recibo') {
          <path d="M4 2h8v12l-2-1.25L8 14l-2-1.25L4 14zM6 5.5h4M6 8.5h4" />
        }
        @case ('lapis') {
          <path d="M10.5 3 13 5.5l-7 7H3.5V10z" />
        }
        @case ('erro') {
          <circle cx="8" cy="8" r="6.2" />
          <path d="M8 4.5v4.2M8 11.3v.2" />
        }
      }
    </svg>
  `,
  styles: `
    :host {
      display: inline-flex;
      width: 16px;
      height: 16px;
    }

    svg {
      width: 100%;
      height: 100%;
      fill: none;
      stroke: currentColor;
      stroke-width: 1.5;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
  `,
})
export class Icone {
  readonly nome = input.required<NomeDoIcone>();
}
