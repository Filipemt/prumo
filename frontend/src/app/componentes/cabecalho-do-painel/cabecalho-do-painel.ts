import { Component, input, output } from '@angular/core';
import { Params, RouterLink } from '@angular/router';
import { Icone, NomeDoIcone } from '../icone/icone';
import { Link } from '../link/link';

/**
 * Componente "Cabeçalho do painel" do design: ícone e título à esquerda; à direita, um link, uma
 * ação, um texto ou nada.
 */
@Component({
  selector: 'app-cabecalho-do-painel',
  imports: [Icone, Link, RouterLink],
  host: { '[class.acesso-do-celular]': 'acessoDoCelular()' },
  templateUrl: './cabecalho-do-painel.html',
  styleUrl: './cabecalho-do-painel.css',
})
export class CabecalhoDoPainel {
  readonly icone = input.required<NomeDoIcone>();
  readonly titulo = input.required<string>();
  readonly idDoTitulo = input.required<string>();
  readonly direita = input<'nenhum' | 'link' | 'acao' | 'texto'>('nenhum');
  readonly texto = input<string>();
  readonly rota = input<string>();
  readonly parametros = input<Params>();
  /** O texto do link ou da ação. */
  readonly rotuloDoLink = input<string>();
  /** Quando o texto da ação, sozinho, não diz sobre o quê ela é. */
  readonly nomeAcessivel = input<string>();
  /** O link vale no painel inteiro e some no computador, onde o menu lateral já leva à área. */
  readonly acessoDoCelular = input(false);
  /** A ação foi acionada; leva o botão, para o foco voltar a ele. */
  readonly acionar = output<HTMLElement>();
}
