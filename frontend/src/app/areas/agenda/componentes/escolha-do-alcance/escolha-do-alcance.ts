import { Component, input, model } from '@angular/core';
import type { Alcance } from '../../dados/evento';
import { NOMES_DO_ALCANCE } from '../../dados/quando';

/** Em quais ocorrências de um evento repetido a mudança vale. */
@Component({
  selector: 'app-escolha-do-alcance',
  templateUrl: './escolha-do-alcance.html',
  styleUrl: './escolha-do-alcance.css',
})
export class EscolhaDoAlcance {
  readonly opcoes = input<Alcance[]>(['SOMENTE_ESTE', 'ESTE_E_SEGUINTES', 'TODOS']);
  readonly valor = model.required<Alcance>();
  readonly parada = input(false);

  protected readonly nomes = NOMES_DO_ALCANCE;
}
