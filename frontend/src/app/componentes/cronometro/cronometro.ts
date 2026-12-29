import { Component, input } from '@angular/core';

/** Componente "Cronômetro" do design: em andamento tem o ponto aceso; concluído, não. */
@Component({
  selector: 'app-cronometro',
  templateUrl: './cronometro.html',
  styleUrl: './cronometro.css',
})
export class Cronometro {
  readonly rotulo = input.required<string>();
  readonly valor = input.required<string>();
  readonly aoVivo = input(false);
}
