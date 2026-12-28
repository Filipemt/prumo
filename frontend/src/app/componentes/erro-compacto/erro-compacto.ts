import { Component, input, output } from '@angular/core';
import { Icone } from '../icone/icone';
import { Link } from '../link/link';

/** Componente "Erro compacto" do design: a falha dentro de um painel. */
@Component({
  selector: 'app-erro-compacto',
  imports: [Icone, Link],
  host: { role: 'alert' },
  templateUrl: './erro-compacto.html',
  styleUrl: './erro-compacto.css',
})
export class ErroCompacto {
  readonly contexto = input.required<string>();
  readonly tentarDeNovo = output();
}
