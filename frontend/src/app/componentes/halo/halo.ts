import { Component, input } from '@angular/core';

/** Componente "Halo" do design. Só o de Entrar tem o ponto. A posição é de quem o usa. */
@Component({
  selector: 'app-halo',
  host: { 'aria-hidden': 'true', '[class.entrar]': "variante() === 'entrar'" },
  templateUrl: './halo.html',
  styleUrl: './halo.css',
})
export class Halo {
  readonly variante = input<'interno' | 'entrar'>('interno');
}
