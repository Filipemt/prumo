import { Component } from '@angular/core';
import { CabecalhoDoPainel } from '@componentes/cabecalho-do-painel/cabecalho-do-painel';
import { Esqueleto } from '@componentes/esqueleto/esqueleto';
import { Painel } from '@componentes/painel/painel';

/** Os dois painéis de Fichas antes da resposta. */
@Component({
  selector: 'app-carregando-fichas',
  imports: [CabecalhoDoPainel, Esqueleto, Painel],
  templateUrl: './carregando-fichas.html',
  styleUrl: './carregando-fichas.css',
})
export class CarregandoFichas {
  protected readonly dias = [1, 2, 3, 4, 5, 6, 7];
  protected readonly fichas = [1, 2, 3];
}
