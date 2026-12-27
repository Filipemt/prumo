import { Component, input, output } from '@angular/core';
import { Params, RouterLink } from '@angular/router';
import { Icone, NomeDoIcone } from '../botoes/icone';
import { Link } from '../botoes/link';

/**
 * Componente "Cabeçalho do painel" do design: ícone e título à esquerda; à direita, um link, uma
 * ação, um texto ou nada.
 */
@Component({
  selector: 'app-cabecalho-do-painel',
  imports: [Icone, Link, RouterLink],
  host: { '[class.acesso-do-celular]': 'acessoDoCelular()' },
  template: `
    <app-icone [nome]="icone()" />
    <h2 [id]="idDoTitulo()">{{ titulo() }}</h2>
    @if (direita() === 'link') {
      <a appLink [routerLink]="rota()" [queryParams]="parametros()">{{ rotuloDoLink() }}</a>
    } @else if (direita() === 'acao') {
      <button
        appLink
        icone="inicio"
        nome="lapis"
        type="button"
        [attr.aria-label]="nomeAcessivel()"
        (click)="acionar.emit($any($event.currentTarget))"
      >
        {{ rotuloDoLink() }}
      </button>
    } @else if (direita() === 'texto') {
      <p class="texto">{{ texto() }}</p>
    }
  `,
  styles: `
    :host {
      display: flex;
      /* Em coluna estreita a ação desce em vez de espremer o título. */
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
      min-height: 20px;
    }

    app-icone {
      color: var(--cor-destaque);
    }

    h2 {
      font-size: 16px;
      font-weight: 600;
    }

    a,
    button,
    .texto {
      margin-left: auto;
    }

    /* 44 px de toque sem mudar o desenho; posicionado para ficar acima do conteúdo vizinho. */
    :host(:not(.acesso-do-celular)) a,
    button {
      display: inline-flex;
      position: relative;
      min-height: var(--alvo-toque);
      margin-block: -12px;
      white-space: nowrap;
    }

    .texto {
      color: var(--cor-apoio);
      font-size: 12px;
    }

    /* O link cobre o painel inteiro, que é quem dá a posição de referência. */
    :host(.acesso-do-celular) a::after {
      position: absolute;
      inset: 0;
      content: '';
    }

    @media (width >= 900px) {
      :host(.acesso-do-celular) a {
        display: none;
      }
    }
  `,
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
