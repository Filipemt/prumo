import { Injector, Signal, afterNextRender, computed, inject, signal } from '@angular/core';
import { Lancamento } from './resumo';

/**
 * O formulário de uma tela: o que está aberto, o anúncio do que foi gravado e o foco depois que a
 * folha sai. Criada na construção da tela, que põe o `app-formulario-do-lancamento` no template.
 */
export class FolhaDoLancamento {
  private readonly injetor = inject(Injector);

  private readonly estado = signal<{ lancamento: Lancamento | null; origem: HTMLElement } | null>(
    null,
  );
  /** O formulário aberto e o botão que o abriu. */
  readonly aberto = this.estado.asReadonly();

  private devolverFoco = false;
  /** O que acabou de ser gravado, à espera de a folha sair para ser anunciado. */
  gravacao = '';
  private readonly anunciado = signal<{ texto: string; contexto: unknown } | null>(null);
  readonly confirmacao = computed(() => {
    const anunciado = this.anunciado();
    return anunciado && anunciado.contexto === this.contexto() ? anunciado.texto : '';
  });

  /**
   * @param contexto o que a tela mostra; o anúncio de uma gravação vale enquanto ele não muda.
   * @param reserva para onde vai o foco quando quem abriu o formulário já não está na tela.
   */
  constructor(
    private readonly contexto: Signal<unknown>,
    private readonly reserva: () => void,
  ) {}

  abrir(lancamento: Lancamento | null, origem: HTMLElement): void {
    this.gravacao = '';
    this.anunciado.set(null);
    this.estado.set({ lancamento, origem });
  }

  fechar(): void {
    const origem = this.estado()?.origem;
    if (!origem) {
      return;
    }
    this.estado.set(null);
    this.devolverFoco = true;
    // Só depois de a folha sair: enquanto ela está aberta, o resto da página não aceita foco.
    afterNextRender(
      () => {
        this.anunciado.set({ texto: this.gravacao, contexto: this.contexto() });
        if (origem.isConnected) {
          origem.focus();
        } else {
          this.reserva();
        }
      },
      { injector: this.injetor },
    );
  }

  /** A linha que abriu o formulário pode sumir com os valores novos. */
  reporFocoPerdido(): void {
    if (!this.devolverFoco) {
      return;
    }
    this.devolverFoco = false;
    afterNextRender(
      () => {
        if (document.activeElement === document.body) {
          this.reserva();
        }
      },
      { injector: this.injetor },
    );
  }
}
