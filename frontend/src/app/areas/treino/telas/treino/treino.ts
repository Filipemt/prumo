import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { dataPorExtenso } from '@nucleo/formato/data-por-extenso';
import { CabecalhoDeTela } from '@componentes/cabecalho-de-tela/cabecalho-de-tela';
import { Link } from '@componentes/link/link';
import { RELOGIO } from '@nucleo/formato/relogio';

/** A entrada da área Treino. O treino do dia entra na história dele. */
@Component({
  selector: 'app-treino',
  imports: [CabecalhoDeTela, Link, RouterLink],
  templateUrl: './treino.html',
  styleUrl: './treino.css',
})
export class Treino {
  protected readonly data = dataPorExtenso(inject(RELOGIO)());
}
