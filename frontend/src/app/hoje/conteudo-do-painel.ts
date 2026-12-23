import { Component, ElementRef, computed, inject, input, output } from '@angular/core';
import { Botao } from '../componentes/botao';
import { Esqueleto } from '../componentes/esqueleto';
import { EstadoDeErro } from '../componentes/estado-de-erro';
import { EstadoVazio } from '../componentes/estado-vazio';
import { NomeDoIcone } from '../componentes/icone';

export type EstadoDoPainel = 'em-breve' | 'carregando' | 'vazio' | 'erro' | 'conteudo';

/**
 * O corpo de um painel de Hoje, conforme a carga da área dele. Quem carrega informa o `estado`,
 * projeta o conteúdo e atende ao `tentarDeNovo`.
 */
@Component({
  selector: 'app-conteudo-do-painel',
  imports: [Botao, Esqueleto, EstadoDeErro, EstadoVazio],
  templateUrl: './conteudo-do-painel.html',
  styleUrl: './conteudo-do-painel.css',
})
export class ConteudoDoPainel {
  readonly estado = input.required<EstadoDoPainel>();
  /** Nome do painel, usado nas mensagens. */
  readonly titulo = input.required<string>();
  readonly icone = input.required<NomeDoIcone>();
  readonly tentarDeNovo = output<void>();

  private readonly elemento = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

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

  protected repetir(): void {
    // O botão some ao recarregar; sem isto o foco cairia no início da página.
    this.elemento.tabIndex = -1;
    this.elemento.focus();
    this.tentarDeNovo.emit();
  }
}
