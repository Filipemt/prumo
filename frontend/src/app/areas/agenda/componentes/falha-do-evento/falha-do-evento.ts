import { Component, input } from '@angular/core';
import { Alerta, Aviso } from '@componentes/alerta/alerta';
import { Botao } from '@componentes/botao/botao';
import { URL_PARA_CONECTAR } from '../../dados/conexao';

/** O aviso de uma escrita que falhou; com a agenda desconectada, o caminho para conectar. */
@Component({
  selector: 'app-falha-do-evento',
  imports: [Alerta, Botao],
  templateUrl: './falha-do-evento.html',
  styleUrl: './falha-do-evento.css',
})
export class FalhaDoEvento {
  readonly aviso = input.required<Aviso>();
  readonly desconectada = input(false);

  protected readonly conectar = URL_PARA_CONECTAR;
}
