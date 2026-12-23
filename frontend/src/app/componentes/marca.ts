import { Component } from '@angular/core';

@Component({
  selector: 'app-marca',
  template: `
    <svg viewBox="0 0 14 22" aria-hidden="true" focusable="false">
      <path class="fio" d="M7 0v11" />
      <path class="peso" d="M7 22 1 12h12z" />
    </svg>
    <span>prumo</span>
  `,
  styles: `
    :host {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 0 0 24px 12px;
      font-size: 18px;
      font-weight: 700;
      letter-spacing: -0.02em;
    }

    svg {
      width: 14px;
      height: 22px;
    }

    .fio {
      fill: none;
      stroke: currentColor;
      stroke-width: 1.5;
    }

    .peso {
      fill: var(--cor-destaque);
    }
  `,
})
export class Marca {}
