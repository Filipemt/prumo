import { Component } from '@angular/core';
import { CabecalhoDoPainel } from '@componentes/cabecalho-do-painel/cabecalho-do-painel';
import { Esqueleto } from '@componentes/esqueleto/esqueleto';
import { Painel } from '@componentes/painel/painel';

/** O painel da lista com esqueletos no lugar das linhas, como o de "Finanças · Carregando". */
@Component({
  selector: 'app-carregando-lancamentos',
  imports: [CabecalhoDoPainel, Esqueleto, Painel],
  templateUrl: './carregando-lancamentos.html',
  styleUrl: './carregando-lancamentos.css',
})
export class CarregandoLancamentos {
  protected readonly linhas = [150, 120, 170, 130, 160, 140];
}
