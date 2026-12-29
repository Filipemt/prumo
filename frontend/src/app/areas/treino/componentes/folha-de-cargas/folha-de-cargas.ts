import {
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  input,
  output,
  viewChild,
} from '@angular/core';
import { Alerta } from '@componentes/alerta/alerta';
import { Botao } from '@componentes/botao/botao';
import { Esqueleto } from '@componentes/esqueleto/esqueleto';
import { FolhaInferior } from '@componentes/folha-inferior/folha-inferior';
import { LinhaDeDetalhe } from '@componentes/linha-de-detalhe/linha-de-detalhe';
import { VazioCompacto } from '@componentes/vazio-compacto/vazio-compacto';
import type { CargaDoTreino } from '../../dados/historico';
import type { PaginasPorCursor } from '../../dados/paginas-por-cursor';
import { linhaDaCarga } from '../../dados/textos-do-historico';

/** "Cargas do exercício": a carga de um exercício por data. */
@Component({
  selector: 'app-folha-de-cargas',
  imports: [Alerta, Botao, Esqueleto, FolhaInferior, LinhaDeDetalhe, VazioCompacto],
  templateUrl: './folha-de-cargas.html',
  styleUrl: './folha-de-cargas.css',
})
export class FolhaDeCargas {
  /** O nome na linha tocada, até o do cadastro chegar. */
  readonly nome = input.required<string>();
  readonly cargas = input.required<PaginasPorCursor<CargaDoTreino>>();
  readonly fechar = output();

  private readonly elemento = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injetor = inject(Injector);
  private readonly botaoFechar = viewChild.required('botaoFechar', {
    read: ElementRef<HTMLButtonElement>,
  });

  protected readonly titulo = computed(() => this.cargas().nome() ?? this.nome());
  protected readonly linhas = computed(() => this.cargas().itens().map(linhaDaCarga));
  protected readonly anuncio = computed(() => {
    const cargas = this.cargas();
    if (cargas.carregandoMais()) {
      return 'Carregando cargas anteriores';
    }
    return {
      carregando: 'Carregando as cargas',
      erro: '',
      vazio: '',
      conteudo: 'Cargas carregadas',
    }[cargas.estado()];
  });

  protected tentarDeNovo(): void {
    // O botão some ao recarregar; sem isto o foco sairia da folha.
    this.botaoFechar().nativeElement.focus();
    this.cargas().carregar();
  }

  protected carregarMais(): void {
    this.cargas().carregarMais((primeiroNovo) => this.manterOFoco(primeiroNovo));
  }

  /** Sem mais páginas, o botão some; quem estava nele vai para a primeira linha que chegou. */
  private manterOFoco(posicao: number): void {
    const botao = this.elemento.nativeElement.querySelector('.mais');
    if (this.cargas().temMais() || !botao || botao !== document.activeElement) {
      return;
    }
    afterNextRender(
      () => this.elemento.nativeElement.querySelectorAll<HTMLElement>('li')[posicao]?.focus(),
      { injector: this.injetor },
    );
  }
}
