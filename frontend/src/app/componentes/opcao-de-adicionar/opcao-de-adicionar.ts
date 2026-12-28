import { Component, input, output } from '@angular/core';
import { Icone, NomeDoIcone } from '../icone/icone';

/** Componente "Opção de adicionar" do design. */
@Component({
  selector: 'app-opcao-de-adicionar',
  imports: [Icone],
  templateUrl: './opcao-de-adicionar.html',
  styleUrl: './opcao-de-adicionar.css',
})
export class OpcaoDeAdicionar {
  readonly icone = input.required<NomeDoIcone>();
  readonly titulo = input.required<string>();
  readonly descricao = input.required<string>();
  readonly escolher = output<void>();
}
