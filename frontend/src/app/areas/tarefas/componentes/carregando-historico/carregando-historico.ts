import { Component } from '@angular/core';
import { Esqueleto } from '@componentes/esqueleto/esqueleto';
import { Painel } from '@componentes/painel/painel';

/** Os cartões de dia com esqueletos, como no board "Histórico de tarefas · Carregando". */
@Component({
  selector: 'app-carregando-historico',
  imports: [Esqueleto, Painel],
  templateUrl: './carregando-historico.html',
  styleUrl: './carregando-historico.css',
})
export class CarregandoHistorico {
  /** As larguras das linhas de cada cartão. */
  protected readonly dias = [
    [177, 129],
    [145, 200, 161],
  ];
}
