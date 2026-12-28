import { Component } from '@angular/core';
import { Esqueleto } from '@componentes/esqueleto/esqueleto';
import { Painel } from '@componentes/painel/painel';

/** Os cartões de treino com esqueletos, como no board "Histórico de treino · Carregando". */
@Component({
  selector: 'app-carregando-historico-de-treino',
  imports: [Esqueleto, Painel],
  templateUrl: './carregando-historico-de-treino.html',
  styleUrl: './carregando-historico-de-treino.css',
})
export class CarregandoHistoricoDeTreino {
  /** As larguras das linhas de cada cartão. */
  protected readonly treinos = [
    [177, 129, 161],
    [145, 200],
  ];
}
