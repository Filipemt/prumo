import {
  Component,
  Injector,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChildren,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { dataPorExtenso } from '@nucleo/formato/data-por-extenso';
import { Alerta } from '@componentes/alerta/alerta';
import { Botao } from '@componentes/botao/botao';
import { BotaoIcone } from '@componentes/botao-icone/botao-icone';
import { CabecalhoDeTela } from '@componentes/cabecalho-de-tela/cabecalho-de-tela';
import { EstadoDeErro } from '@componentes/estado-de-erro/estado-de-erro';
import { Link } from '@componentes/link/link';
import { FUSO } from '@nucleo/formato/fuso';
import { RELOGIO } from '@nucleo/formato/relogio';
import { CarregandoTarefas } from '../../componentes/carregando-tarefas/carregando-tarefas';
import { FolhaDaTarefa } from '../../componentes/folha-da-tarefa/folha-da-tarefa';
import {
  PedidoDeEditar,
  SecaoDeTarefas,
} from '../../componentes/secao-de-tarefas/secao-de-tarefas';
import { ListaDeTarefas } from '../../dados/lista-de-tarefas';
import { TipoDeTarefa } from '../../dados/tarefa';

/** As tarefas de hoje: adicionar, marcar, editar, remover e ordenar. */
@Component({
  selector: 'app-tarefas',
  imports: [
    Alerta,
    Botao,
    BotaoIcone,
    CabecalhoDeTela,
    CarregandoTarefas,
    EstadoDeErro,
    FolhaDaTarefa,
    Link,
    RouterLink,
    SecaoDeTarefas,
  ],
  providers: [ListaDeTarefas],
  templateUrl: './tarefas.html',
  styleUrl: './tarefas.css',
})
export class Tarefas {
  protected readonly lista = inject(ListaDeTarefas);
  private readonly agora = inject(RELOGIO)();
  private readonly fuso = inject(FUSO)();
  private readonly secoes = viewChildren(SecaoDeTarefas);
  private readonly injetor = inject(Injector);

  protected readonly tipos: TipoDeTarefa[] = ['DIARIA', 'AVULSA'];
  /** O dia é o do servidor; antes da resposta, o do aparelho. */
  protected readonly data = computed(() => {
    const dia = this.lista.dia();
    // O dia do servidor é só uma data: ao meio-dia em UTC ela cai no mesmo dia em UTC.
    return dia
      ? dataPorExtenso(new Date(`${dia}T12:00:00Z`), 'UTC')
      : dataPorExtenso(this.agora, this.fuso);
  });
  protected readonly anuncio = computed(
    () =>
      ({ carregando: 'Carregando Tarefas', conteudo: 'Tarefas carregadas', erro: '' })[
        this.lista.estado()
      ],
  );
  protected readonly editando = signal<PedidoDeEditar | null>(null);

  constructor() {
    this.lista.carregar();
  }

  /** O foco volta a quem abriu a folha; removida a linha, ao campo rápido da seção dela. */
  protected fechar(removida: boolean): void {
    const { tarefa, origem } = this.editando()!;
    this.editando.set(null);
    // Só depois que o diálogo sai: enquanto ele está aberto, o resto da tela não recebe foco.
    afterNextRender(
      () => {
        if (!removida && origem.isConnected) {
          origem.focus();
        } else {
          this.secoes()
            .find((secao) => secao.tipo() === tarefa.tipo)
            ?.focarCampo();
        }
      },
      { injector: this.injetor },
    );
  }
}
