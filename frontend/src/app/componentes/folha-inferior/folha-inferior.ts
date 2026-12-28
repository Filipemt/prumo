import { DOCUMENT } from '@angular/common';
import {
  Component,
  ElementRef,
  afterNextRender,
  inject,
  input,
  output,
  viewChild,
} from '@angular/core';
import { BotaoIcone } from '../botao-icone/botao-icone';

const FOCAVEIS = 'button, input, select, textarea, a[href]';

/**
 * Componente "Folha inferior" do design: painel preso embaixo no celular e diálogo no meio a
 * partir de 900 px. Abre ao ser criada; quem a usa a remove quando ela pede para `fechar`.
 */
@Component({
  selector: 'app-folha-inferior',
  imports: [BotaoIcone],
  templateUrl: './folha-inferior.html',
  styleUrl: './folha-inferior.css',
  host: { '(keydown)': 'teclar($event)' },
})
export class FolhaInferior {
  readonly titulo = input.required<string>();
  readonly texto = input('');
  /** A barra colorida ao lado do título. */
  readonly cor = input<string | null>(null);
  /** Mostra o "Fechar" no alto da folha. */
  readonly fechavel = input(false);
  /** O diálogo mais largo dos formulários no computador. */
  readonly larga = input(false);
  /** Esc, ou o gesto de voltar do sistema. */
  readonly fechar = output();

  private readonly documento = inject(DOCUMENT);
  private readonly dialogo = viewChild.required<ElementRef<HTMLDialogElement>>('dialogo');

  constructor() {
    afterNextRender(() => {
      const dialogo = this.dialogo().nativeElement;
      dialogo.showModal();
      dialogo.querySelector<HTMLElement>('[data-foco-inicial]')?.focus();
    });
  }

  /** O gesto de voltar do sistema, que também pede para fechar. */
  protected cancelar(evento: Event): void {
    evento.preventDefault();
    this.fechar.emit();
  }

  /**
   * O navegador pode fechar o diálogo sem aceitar o cancelamento. Quem decide se a folha sai é
   * quem a usa: até ser removida, ela volta a abrir.
   */
  protected reabrir(): void {
    this.fechar.emit();
    const dialogo = this.dialogo().nativeElement;
    queueMicrotask(() => {
      if (dialogo.isConnected && !dialogo.open) {
        dialogo.showModal();
      }
    });
  }

  protected teclar(evento: KeyboardEvent): void {
    if (evento.key === 'Escape') {
      // Barrado na tecla, o Esc não vira um fechamento do próprio navegador.
      evento.preventDefault();
      this.fechar.emit();
    } else if (evento.key === 'Tab') {
      this.darAVolta(evento);
    }
  }

  /** O navegador deixa o Tab sair para a própria interface; aqui ele dá a volta na folha. */
  private darAVolta(evento: KeyboardEvent): void {
    // `:disabled` também vale para o que está dentro de um `fieldset` parado.
    const focaveis = [
      ...this.dialogo().nativeElement.querySelectorAll<HTMLElement>(FOCAVEIS),
    ].filter((elemento) => !elemento.matches(':disabled'));
    const [primeiro, ultimo] = [focaveis[0], focaveis.at(-1)];
    const atual = this.documento.activeElement;
    const destino = evento.shiftKey ? atual === primeiro && ultimo : atual === ultimo && primeiro;
    if (destino) {
      evento.preventDefault();
      destino.focus();
    }
  }
}
