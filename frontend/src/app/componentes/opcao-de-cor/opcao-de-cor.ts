import { Component, input, output } from '@angular/core';

/** Componente "Opção de cor" do design, sobre um rádio. Variante é o "Estado". */
@Component({
  selector: 'app-opcao-de-cor',
  templateUrl: './opcao-de-cor.html',
  styleUrl: './opcao-de-cor.css',
})
export class OpcaoDeCor {
  readonly grupo = input.required<string>();
  readonly valor = input.required<string>();
  readonly nome = input.required<string>();
  readonly cor = input.required<string>();
  readonly escolhida = input(false);
  readonly escolher = output<string>();
}
