import { Component, ElementRef, computed, inject, input } from '@angular/core';
import { Esqueleto } from '@componentes/esqueleto/esqueleto';
import { ErroCompacto } from '@componentes/erro-compacto/erro-compacto';
import { VazioCompacto } from '@componentes/vazio-compacto/vazio-compacto';

/** A falha só existe com a ação que a repete, para não haver "Tentar de novo" sem efeito. */
export interface FalhaDoPainel {
  tentarDeNovo: () => void;
}

export type EstadoDoPainel = 'em-breve' | 'carregando' | 'vazio' | 'conteudo' | FalhaDoPainel;

/**
 * O corpo de um painel de Hoje, conforme a carga da área dele. Quem carrega informa o `estado` e
 * projeta o conteúdo e, se o design der um próprio, o esqueleto (`[esqueleto]`).
 */
@Component({
  selector: 'app-conteudo-do-painel',
  imports: [ErroCompacto, Esqueleto, VazioCompacto],
  templateUrl: './conteudo-do-painel.html',
  styleUrl: './conteudo-do-painel.css',
})
export class ConteudoDoPainel {
  readonly estado = input.required<EstadoDoPainel>();
  /** Nome do painel, usado nas mensagens. */
  readonly titulo = input.required<string>();
  /** O que o painel diz quando a área não tem nada a mostrar. */
  readonly textoVazio = input('Nada por aqui');

  private readonly elemento = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  protected readonly falha = computed(() => {
    const estado = this.estado();
    return typeof estado === 'string' ? null : estado;
  });

  /** O erro se anuncia sozinho (`role="alert"`); os outros estados, por aqui. */
  protected readonly anuncio = computed(() => {
    switch (this.estado()) {
      case 'carregando':
        return `Carregando ${this.titulo()}`;
      case 'vazio':
        return `${this.titulo()}: nada por aqui`;
      case 'conteudo':
        return `${this.titulo()}: carregado`;
      default:
        return '';
    }
  });

  protected repetir(falha: FalhaDoPainel): void {
    // O botão some ao recarregar; sem isto o foco cairia no início da página.
    this.elemento.tabIndex = -1;
    this.elemento.focus();
    falha.tentarDeNovo();
  }
}
