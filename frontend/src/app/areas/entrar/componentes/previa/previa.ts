import { Component } from '@angular/core';

/** Prévia ilustrativa de Entrar, só no computador. */
@Component({
  selector: 'aside[appPrevia]',
  templateUrl: './previa.html',
  styleUrl: './previa.css',
})
export class Previa {
  /** Ilustração da tela, fixa e fictícia: nada aqui vem da API. */
  protected readonly indice = [
    { area: 'Agenda', valor: '12:30' },
    { area: 'Tarefas', valor: '3' },
    { area: 'Treino', valor: 'A' },
    { area: 'Dinheiro', valor: '4.280' },
  ];
}
