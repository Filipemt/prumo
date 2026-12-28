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
  templateUrl: './envios-falhos.html',
  styleUrl: './envios-falhos.css',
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
