import {
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  input,
  model,
  signal,
  viewChild,
} from '@angular/core';
import { Icone } from '../icone/icone';
import { MolduraDoCampo } from '../moldura-do-campo/moldura-do-campo';
import { OpcaoDeCor } from '../opcao-de-cor/opcao-de-cor';

export interface Cor {
  valor: string;
  nome: string;
  cor: string;
}

let campos = 0;

/**
 * O "Campo de seleção" com a amostra da cor e, aberto, o seletor de cor do design. As opções abrem
 * dentro do fluxo da folha, para nunca saírem da tela.
 */
@Component({
  selector: 'app-campo-de-cor',
  imports: [Icone, MolduraDoCampo, OpcaoDeCor],
  templateUrl: './campo-de-cor.html',
  styleUrl: './campo-de-cor.css',
})
export class CampoDeCor {
  readonly rotulo = input.required<string>();
  readonly opcoes = input.required<Cor[]>();
  readonly valor = model.required<string>();
  readonly erro = input<string>();

  protected readonly id = `campo-de-cor-${++campos}`;
  protected readonly aberto = signal(false);
  protected readonly atual = computed(
    () => this.opcoes().find((opcao) => opcao.valor === this.valor()) ?? this.opcoes()[0],
  );

  private readonly injetor = inject(Injector);
  private readonly elemento = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly botao = viewChild.required<ElementRef<HTMLButtonElement>>('botao');

  protected alternar(): void {
    this.aberto.update((aberto) => !aberto);
    if (this.aberto()) {
      afterNextRender(
        () => this.elemento.nativeElement.querySelector<HTMLElement>('input:checked')?.focus(),
        { injector: this.injetor },
      );
    }
  }

  /** O clique do ponteiro escolhe e fecha; as setas do teclado só trocam a escolha. */
  protected clicar(evento: MouseEvent): void {
    if (evento.detail > 0 && evento.target instanceof HTMLInputElement) {
      this.recolher();
    }
  }

  /** Com o seletor aberto, Enter e Esc são dele, e não do formulário ou da folha. */
  protected teclar(evento: KeyboardEvent): void {
    if (['Enter', ' ', 'Escape'].includes(evento.key)) {
      evento.preventDefault();
      evento.stopPropagation();
      this.recolher();
    }
  }

  private recolher(): void {
    this.aberto.set(false);
    this.botao().nativeElement.focus();
  }
}
