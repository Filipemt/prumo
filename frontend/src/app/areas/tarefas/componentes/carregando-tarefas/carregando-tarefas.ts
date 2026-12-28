import { Component } from '@angular/core';
import { CabecalhoDoPainel } from '@componentes/cabecalho-do-painel/cabecalho-do-painel';
import { Esqueleto } from '@componentes/esqueleto/esqueleto';
import { Painel } from '@componentes/painel/painel';

/** O esqueleto das duas seções, como no board "Carregando". */
@Component({
  selector: 'app-carregando-tarefas',
  imports: [CabecalhoDoPainel, Esqueleto, Painel],
  templateUrl: './carregando-tarefas.html',
  styleUrl: './carregando-tarefas.css',
})
export class CarregandoTarefas {
  protected readonly secoes = [
    { id: 'diarias', titulo: 'Diárias', larguras: [177, 129, 200] },
    { id: 'avulsas', titulo: 'Avulsas', larguras: [161, 219] },
  ];
}
