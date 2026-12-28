import { Component, model } from '@angular/core';
import type { Visao } from '@areas/agenda/dados/periodo';

let seletores = 0;

/** O "Dia / Semana / Mês" dos boards da Agenda. Variante é a visão ativa. */
@Component({
  selector: 'app-seletor-de-visao',
  templateUrl: './seletor-de-visao.html',
  styleUrl: './seletor-de-visao.css',
})
export class SeletorDeVisao {
  readonly valor = model.required<Visao>();

  protected readonly nome = `visao-${++seletores}`;
  protected readonly visoes: { valor: Visao; rotulo: string }[] = [
    { valor: 'dia', rotulo: 'Dia' },
    { valor: 'semana', rotulo: 'Semana' },
    { valor: 'mes', rotulo: 'Mês' },
  ];
}
