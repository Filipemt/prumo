import { Component, input, output } from '@angular/core';
import { Icone } from '../botoes/icone';
import { Link } from '../botoes/link';

/** Componente "Erro compacto" do design: a falha dentro de um painel. */
@Component({
  selector: 'app-erro-compacto',
  imports: [Icone, Link],
  host: { role: 'alert' },
  template: `
    <p>
      <app-icone nome="erro" />
      <!-- O design não repete o nome do painel; quem ouve o alerta precisa dele. -->
      <span class="so-leitor">{{ contexto() }}:</span>
      <span>Não foi possível carregar.</span>
    </p>
    <button
      appLink
      icone="inicio"
      nome="tentar-de-novo"
      type="button"
      (click)="tentarDeNovo.emit()"
    >
      Tentar de novo
    </button>
  `,
  styles: `
    :host {
      display: grid;
      align-content: start;
      justify-items: center;
      gap: 10px;
      padding-block: 16px;
      font-size: 13px;
      text-align: center;
    }

    p {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    p app-icone {
      flex: none;
      color: var(--cor-perigo);
    }

    /* 44 px de toque sem mudar o desenho; posicionado para ficar acima do link do painel. */
    button {
      position: relative;
      min-height: var(--alvo-toque);
      margin-block: -14px;
    }
  `,
})
export class ErroCompacto {
  readonly contexto = input.required<string>();
  readonly tentarDeNovo = output();
}
