import {
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { Alerta } from '@componentes/alerta/alerta';
import { Botao } from '@componentes/botao/botao';
import { BotaoIcone } from '@componentes/botao-icone/botao-icone';
import { CabecalhoDeTela } from '@componentes/cabecalho-de-tela/cabecalho-de-tela';
import { CabecalhoDoPainel } from '@componentes/cabecalho-do-painel/cabecalho-do-painel';
import { EstadoDeErro } from '@componentes/estado-de-erro/estado-de-erro';
import { EstadoVazio } from '@componentes/estado-vazio/estado-vazio';
import { EtiquetaDaTarefa, LinhaDeTarefa } from '@componentes/linha-de-tarefa/linha-de-tarefa';
import { Painel } from '@componentes/painel/painel';
import { tituloDoDia } from '@nucleo/formato/titulo-do-dia';
import { CarregandoHistorico } from '../../componentes/carregando-historico/carregando-historico';
import { PaginasDoHistorico } from '../../dados/paginas-do-historico';
import { TipoDeTarefa } from '../../dados/tarefa';

const ETIQUETAS: Record<TipoDeTarefa, EtiquetaDaTarefa> = {
  DIARIA: { tipo: 'diaria', rotulo: 'Diária' },
  AVULSA: { tipo: 'ajuste', rotulo: 'Avulsa' },
};

/** O que foi concluído em cada dia. Só consulta. */
@Component({
  selector: 'app-historico-de-tarefas',
  imports: [
    Alerta,
    Botao,
    BotaoIcone,
    CabecalhoDeTela,
    CabecalhoDoPainel,
    CarregandoHistorico,
    EstadoDeErro,
    EstadoVazio,
    LinhaDeTarefa,
    Painel,
    RouterLink,
  ],
  providers: [PaginasDoHistorico],
  templateUrl: './historico-de-tarefas.html',
  styleUrl: './historico-de-tarefas.css',
})
export class HistoricoDeTarefas {
  protected readonly historico = inject(PaginasDoHistorico);
  private readonly elemento = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injetor = inject(Injector);
  private readonly cabecalho = viewChild.required(CabecalhoDeTela);

  protected readonly etiquetas = ETIQUETAS;

  protected readonly dias = computed(() =>
    this.historico.dias().map(({ dia, tarefas }) => ({
      dia,
      tarefas,
      titulo: tituloDoDia(dia, this.historico.hoje()),
      feitas: tarefas.length === 1 ? '1 feita' : `${tarefas.length} feitas`,
    })),
  );

  protected readonly anuncio = computed(() => {
    if (this.historico.carregandoMais()) {
      return 'Carregando dias anteriores';
    }
    return {
      carregando: 'Carregando o histórico',
      erro: '',
      vazio: 'Histórico carregado',
      conteudo: 'Histórico carregado',
    }[this.historico.estado()];
  });

  constructor() {
    this.historico.carregar();
  }

  protected tentarDeNovo(): void {
    // O botão some ao recarregar; sem isto o foco cairia no início da página.
    this.cabecalho().focarTitulo();
    this.historico.carregar();
  }

  protected carregarMais(): void {
    this.historico.carregarMais((primeiroNovo) => this.focarDiaNovo(primeiroNovo));
  }

  /** Sem mais páginas, o botão some; quem estava nele vai para o primeiro dia que chegou. */
  private focarDiaNovo(posicao: number): void {
    const botao = this.elemento.nativeElement.querySelector('.mais button');
    if (this.historico.temMais() || !botao || botao !== document.activeElement) {
      return;
    }
    afterNextRender(
      () => this.elemento.nativeElement.querySelectorAll<HTMLElement>('section')[posicao]?.focus(),
      { injector: this.injetor },
    );
  }
}
