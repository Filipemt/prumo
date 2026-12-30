import {
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { Alerta } from '@componentes/alerta/alerta';
import { Botao } from '@componentes/botao/botao';
import { BotaoIcone } from '@componentes/botao-icone/botao-icone';
import { CabecalhoDeTela } from '@componentes/cabecalho-de-tela/cabecalho-de-tela';
import { EstadoDeErro } from '@componentes/estado-de-erro/estado-de-erro';
import { EstadoVazio } from '@componentes/estado-vazio/estado-vazio';
import { hojeNoFuso } from '@nucleo/formato/datas';
import { FUSO } from '@nucleo/formato/fuso';
import { RELOGIO } from '@nucleo/formato/relogio';
import { CarregandoHistoricoDeTreino } from '../../componentes/carregando-historico-de-treino/carregando-historico-de-treino';
import { FolhaDeCargas } from '../../componentes/folha-de-cargas/folha-de-cargas';
import {
  ExercicioEscolhido,
  PainelDoTreinoFeito,
} from '../../componentes/painel-do-treino-feito/painel-do-treino-feito';
import type { CargaDoTreino, TreinoFeito } from '../../dados/historico';
import { HistoricoDeTreinoApi } from '../../dados/historico-api';
import { PaginasPorCursor } from '../../dados/paginas-por-cursor';

/** Os treinos já feitos e, por exercício, as cargas. Só consulta. */
@Component({
  selector: 'app-historico-de-treino',
  imports: [
    Alerta,
    Botao,
    BotaoIcone,
    CabecalhoDeTela,
    CarregandoHistoricoDeTreino,
    EstadoDeErro,
    EstadoVazio,
    FolhaDeCargas,
    PainelDoTreinoFeito,
    RouterLink,
  ],
  templateUrl: './historico-de-treino.html',
  styleUrl: './historico-de-treino.css',
})
export class HistoricoDeTreino {
  private readonly api = inject(HistoricoDeTreinoApi);
  private readonly destruido = inject(DestroyRef);
  private readonly elemento = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injetor = inject(Injector);
  private readonly cabecalho = viewChild.required(CabecalhoDeTela);

  protected readonly hoje = hojeNoFuso(inject(RELOGIO)(), inject(FUSO)());
  protected readonly treinos = new PaginasPorCursor<TreinoFeito>(
    (antes) => this.api.treinos(antes),
    this.destruido,
  );
  /** Uma lista por exercício: fechar a folha não perde o pedido, e as respostas não se misturam. */
  private readonly porExercicio = new Map<number, PaginasPorCursor<CargaDoTreino>>();
  protected readonly aberto = signal<
    (ExercicioEscolhido & { cargas: PaginasPorCursor<CargaDoTreino> }) | null
  >(null);

  protected readonly anuncio = computed(() => {
    if (this.treinos.carregandoMais()) {
      return 'Carregando treinos anteriores';
    }
    return {
      carregando: 'Carregando o histórico',
      erro: '',
      vazio: 'Histórico carregado',
      conteudo: 'Histórico carregado',
    }[this.treinos.estado()];
  });

  constructor() {
    this.treinos.carregar();
  }

  protected tentarDeNovo(): void {
    // O botão some ao recarregar; sem isto o foco cairia no início da página.
    this.cabecalho().focarTitulo();
    this.treinos.carregar();
  }

  protected abrir(exercicio: ExercicioEscolhido): void {
    let cargas = this.porExercicio.get(exercicio.id);
    if (!cargas) {
      cargas = new PaginasPorCursor<CargaDoTreino>(
        (antes) => this.api.cargas(exercicio.id, antes),
        this.destruido,
      );
      this.porExercicio.set(exercicio.id, cargas);
    }
    cargas.carregar();
    this.aberto.set({ ...exercicio, cargas });
  }

  protected fechar(): void {
    const { origem } = this.aberto()!;
    this.aberto.set(null);
    afterNextRender(() => origem.focus(), { injector: this.injetor });
  }

  protected carregarMais(): void {
    this.treinos.carregarMais((primeiroNovo) => this.focarTreinoNovo(primeiroNovo));
  }

  /** Sem mais páginas, o botão some; quem estava nele vai para o primeiro treino que chegou. */
  private focarTreinoNovo(posicao: number): void {
    const botao = this.elemento.nativeElement.querySelector('.mais button');
    if (this.treinos.temMais() || !botao || botao !== document.activeElement) {
      return;
    }
    afterNextRender(
      () => this.elemento.nativeElement.querySelectorAll<HTMLElement>('section')[posicao]?.focus(),
      { injector: this.injetor },
    );
  }
}
