import { Component } from '@angular/core';
import { CabecalhoDoPainel } from '@componentes/cabecalho-do-painel/cabecalho-do-painel';
import { Esqueleto } from '@componentes/esqueleto/esqueleto';
import { Painel } from '@componentes/painel/painel';

/** Os dois painéis do treino antes da resposta. */
@Component({
  selector: 'app-carregando-treino',
  imports: [CabecalhoDoPainel, Esqueleto, Painel],
  templateUrl: './carregando-treino.html',
  styleUrl: './carregando-treino.css',
})
export class CarregandoTreino {
  protected readonly linhas = [1, 2, 3, 4];
}
