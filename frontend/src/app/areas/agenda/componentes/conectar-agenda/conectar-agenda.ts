import { Component, input } from '@angular/core';
import { Botao } from '@componentes/botao/botao';
import { EstadoVazio } from '@componentes/estado-vazio/estado-vazio';
import { URL_PARA_CONECTAR } from '../../dados/conexao';

/** O convite a conectar, quando nunca conectou ou o acesso caiu. */
@Component({
  selector: 'app-conectar-agenda',
  imports: [Botao, EstadoVazio],
  templateUrl: './conectar-agenda.html',
  styleUrl: './conectar-agenda.css',
})
export class ConectarAgenda {
  readonly reconectar = input.required<boolean>();

  protected readonly url = URL_PARA_CONECTAR;
}
