import { Component, inject, output } from '@angular/core';
import { Alerta } from '@componentes/alerta/alerta';
import { Link } from '@componentes/link/link';
import { LancamentosApi } from '../../dados/lancamentos-api';

/**
 * Os envios que falharam depois de o formulário fechar. Ficam até "Dispensar", em um aviso só,
 * uma linha por envio. Quem o usa o põe onde estiver à vista: na tela ou na folha aberta.
 */
@Component({
  selector: 'app-envios-falhos',
  imports: [Alerta, Link],
  template: `
    @if (falhas().length) {
      <app-alerta [titulo]="falhas()" texto="Confira a lista antes de lançar de novo.">
        <button appLink icone="nenhum" type="button" (click)="dispensar()">Dispensar</button>
      </app-alerta>
    }
  `,
  styles: `
    :host {
      display: contents;
    }

    button {
      min-height: var(--alvo-toque);
      margin-bottom: -12px;
      color: var(--cor-perigo);
      font-size: inherit;
      text-decoration: underline;
    }
  `,
})
export class EnviosFalhos {
  private readonly api = inject(LancamentosApi);
  protected readonly falhas = this.api.falhasTardias;
  /** O botão some com o aviso: quem usa leva o foco a outro lugar. */
  readonly dispensado = output();

  protected dispensar(): void {
    this.api.dispensarFalhas();
    this.dispensado.emit();
  }
}
