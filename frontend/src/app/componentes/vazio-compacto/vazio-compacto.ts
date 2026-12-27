import { Component, input } from '@angular/core';

/** Componente "Vazio compacto" do design: uma linha dentro de um painel. */
@Component({
  selector: 'app-vazio-compacto',
  templateUrl: './vazio-compacto.html',
  styleUrl: './vazio-compacto.css',
})
export class VazioCompacto {
  readonly texto = input.required<string>();
}
