import { Botao } from '../componentes/botao';
import { BotaoIcone } from '../componentes/botao-icone';
import { Painel } from '../componentes/painel';
import { Component, ElementRef, inject, input, signal } from '@angular/core';
import { Router } from '@angular/router';
import { descartarRotaPedida } from '../sessao/rota-pedida';
import { Sessao } from '../sessao/sessao';
import { Icone } from '../componentes/icone';

/** Nome, e-mail e "Sair". Não foi desenhado: segue os componentes do design. */
@Component({
  selector: 'app-menu-da-conta',
  imports: [Botao, BotaoIcone, Icone, Painel],
  templateUrl: './menu-da-conta.html',
  styleUrl: './menu-da-conta.css',
  host: {
    '(document:click)': 'fecharSeForaDoMenu($event)',
    '(document:keydown.escape)': 'fecharPeloTeclado()',
  },
})
export class MenuDaConta {
  private readonly sessao = inject(Sessao);
  private readonly router = inject(Router);
  private readonly elemento = inject<ElementRef<HTMLElement>>(ElementRef);

  /** No celular a conta é um ícone no topo; no computador, o nome no rodapé do menu. */
  readonly noTopo = input(false);

  protected readonly usuario = this.sessao.usuario;
  protected readonly aberto = signal(false);
  protected readonly saindo = signal(false);
  protected readonly falhou = signal(false);

  protected alternar(): void {
    this.falhou.set(false);
    this.aberto.update((aberto) => !aberto);
  }

  protected fecharSeForaDoMenu(evento: Event): void {
    if (!this.elemento.nativeElement.contains(evento.target as Node)) {
      this.aberto.set(false);
    }
  }

  protected fecharPeloTeclado(): void {
    if (this.aberto()) {
      this.aberto.set(false);
      this.elemento.nativeElement.querySelector<HTMLElement>('.gatilho')?.focus();
    }
  }

  /** Espera o foco andar antes de fechar, para o Tab não partir de um elemento removido. */
  protected fecharDepoisDoTab(): void {
    setTimeout(() => this.aberto.set(false));
  }

  protected sair(): void {
    this.saindo.set(true);
    this.falhou.set(false);
    this.sessao.sair().subscribe({
      next: () => {
        descartarRotaPedida();
        void this.router.navigateByUrl('/entrar');
      },
      error: () => {
        this.saindo.set(false);
        this.falhou.set(true);
      },
    });
  }
}
