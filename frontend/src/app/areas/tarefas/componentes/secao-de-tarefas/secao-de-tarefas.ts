import {
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { Alerta } from '@componentes/alerta/alerta';
import { CabecalhoDoPainel } from '@componentes/cabecalho-do-painel/cabecalho-do-painel';
import { CampoRapido } from '@componentes/campo-rapido/campo-rapido';
import { LinhaDeTarefaEditavel } from '@componentes/linha-de-tarefa-editavel/linha-de-tarefa-editavel';
import { Painel } from '@componentes/painel/painel';
import { VazioCompacto } from '@componentes/vazio-compacto/vazio-compacto';
import { Arrastar } from '@nucleo/arraste/arrastar';
import { mover } from '@nucleo/arraste/arraste';
import { etiquetaDoPrazo } from '../../dados/etiqueta-do-prazo';
import { ListaDeTarefas } from '../../dados/lista-de-tarefas';
import { Tarefa, TipoDeTarefa } from '../../dados/tarefa';
import { EnvioRapido } from './envio-rapido';

const TEXTOS = {
  DIARIA: { titulo: 'Diárias', vazio: 'Nenhuma tarefa diária', campo: 'Nova tarefa diária' },
  AVULSA: {
    titulo: 'Avulsas',
    vazio: 'Nenhuma tarefa avulsa para hoje',
    campo: 'Nova tarefa avulsa',
  },
} as const;

/** Uma pediu para ser editada: a tarefa e o botão, para o foco voltar a ele. */
export interface PedidoDeEditar {
  tarefa: Tarefa;
  origem: HTMLElement;
}

/** O painel de uma seção: as linhas, na ordem da API, e o campo rápido. */
@Component({
  selector: 'app-secao-de-tarefas',
  imports: [Alerta, CabecalhoDoPainel, CampoRapido, LinhaDeTarefaEditavel, Painel, VazioCompacto],
  templateUrl: './secao-de-tarefas.html',
  styleUrl: './secao-de-tarefas.css',
})
export class SecaoDeTarefas {
  readonly tipo = input.required<TipoDeTarefa>();
  readonly editar = output<PedidoDeEditar>();

  protected readonly lista = inject(ListaDeTarefas);
  private readonly injetor = inject(Injector);
  private readonly elemento = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly campo = viewChild.required(CampoRapido);
  private readonly linhas = viewChild<ElementRef<HTMLElement>>('linhas');

  protected readonly textos = computed(() => TEXTOS[this.tipo()]);
  private readonly daSecao = computed(() =>
    this.tipo() === 'DIARIA' ? this.lista.diarias() : this.lista.avulsas(),
  );
  protected readonly arraste = new Arrastar((ids) => this.lista.reordenar(this.tipo(), ids));
  /** Enquanto se arrasta, a ordem é a do gesto. */
  protected readonly tarefas = computed(() => {
    const tarefas = this.daSecao();
    const ids = this.arraste.atual()?.ids;
    return ids ? [...tarefas].sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id)) : tarefas;
  });
  protected readonly feitas = computed(() => {
    const total = this.daSecao().length;
    const feitas = this.daSecao().filter((tarefa) => tarefa.concluida).length;
    return total ? `${feitas} de ${total} ${total === 1 ? 'feita' : 'feitas'}` : '';
  });
  protected readonly anuncio = signal('');

  protected readonly envio = new EnvioRapido(
    () => this.tipo(),
    () => this.mostrarCampo(),
  );

  protected etiqueta(tarefa: Tarefa) {
    return etiquetaDoPrazo(tarefa.prazo, this.lista.dia());
  }

  focarCampo(): void {
    this.campo().focar();
  }

  protected pegar(evento: PointerEvent, id: number): void {
    const ids = this.daSecao().map((tarefa) => tarefa.id);
    this.arraste.comecar(evento, id, ids, this.linhas()!.nativeElement);
  }

  protected moverPorTecla(tarefa: Tarefa, passo: -1 | 1): void {
    const ids = this.daSecao().map(({ id }) => id);
    const destino = ids.indexOf(tarefa.id) + passo;
    if (destino < 0 || destino >= ids.length) {
      return;
    }
    this.lista.reordenar(this.tipo(), mover(ids, tarefa.id, destino));
    this.anuncio.set(`“${tarefa.titulo}” movida para a posição ${destino + 1} de ${ids.length}`);
    // Mudar a linha de lugar pode tirar o foco da alça.
    this.depoisDeDesenhar(() =>
      this.elemento.querySelectorAll<HTMLElement>('.alca')[destino]?.focus(),
    );
  }

  /** A tarefa nova empurra o campo para baixo, às vezes para trás da barra inferior. */
  private mostrarCampo(): void {
    this.depoisDeDesenhar(() =>
      this.elemento.querySelector('app-campo-rapido')?.scrollIntoView?.({ block: 'nearest' }),
    );
  }

  private depoisDeDesenhar(acao: () => void): void {
    afterNextRender(acao, { injector: this.injetor });
  }
}
