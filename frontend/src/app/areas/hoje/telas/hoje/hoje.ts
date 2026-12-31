import { Component, computed, effect, inject, signal, untracked, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BarraDeProgresso } from '@componentes/barra-de-progresso/barra-de-progresso';
import { Botao } from '@componentes/botao/botao';
import { CabecalhoDeTela } from '@componentes/cabecalho-de-tela/cabecalho-de-tela';
import { EstadoVazio } from '@componentes/estado-vazio/estado-vazio';
import { Esqueleto } from '@componentes/esqueleto/esqueleto';
import { Link } from '@componentes/link/link';
import { Painel } from '@componentes/painel/painel';
import { AgendaDoPeriodo } from '@areas/agenda/dados/agenda-do-periodo';
import { momento } from '@areas/agenda/dados/momento';
import { ListaDeTarefas } from '@areas/tarefas/dados/lista-de-tarefas';
import { AcaoDeAdicionar } from '@estrutura/acao-de-adicionar';
import { AdicionarDeHoje } from '../../componentes/adicionar-de-hoje/adicionar-de-hoje';
import type { EstadoDoPainel } from '../../componentes/conteudo-do-painel/conteudo-do-painel';
import { dataPorExtenso } from '@nucleo/formato/data-por-extenso';
import { saudacaoComNome } from './data-e-saudacao';
import { PainelAgenda } from '../../componentes/painel-agenda/painel-agenda';
import { PainelDinheiro } from '../../componentes/painel-dinheiro/painel-dinheiro';
import { PainelTarefas } from '../../componentes/painel-tarefas/painel-tarefas';
import { PainelTreino } from '../../componentes/painel-treino/painel-treino';
import { PAINEIS, PainelNaTela } from '../../dados/paineis';
import { FUSO } from '@nucleo/formato/fuso';
import { RELOGIO } from '@nucleo/formato/relogio';
import { AreasDaConta } from '@nucleo/sessao/areas-da-conta';
import { Sessao } from '@nucleo/sessao/sessao';

/** Tela inicial: o dia em um só lugar. Cada área liga o próprio painel quando for entregue. */
@Component({
  selector: 'app-hoje',
  imports: [
    AdicionarDeHoje,
    BarraDeProgresso,
    Botao,
    CabecalhoDeTela,
    Esqueleto,
    EstadoVazio,
    Link,
    Painel,
    PainelAgenda,
    PainelDinheiro,
    PainelTarefas,
    PainelTreino,
    RouterLink,
  ],
  providers: [AgendaDoPeriodo, ListaDeTarefas],
  templateUrl: './hoje.html',
  styleUrl: './hoje.css',
})
export class Hoje {
  private readonly agora = inject(RELOGIO)();
  private readonly fuso = inject(FUSO)();
  protected readonly data = dataPorExtenso(this.agora, this.fuso);
  private readonly usuario = inject(Sessao).usuario;
  protected readonly titulo = computed(() =>
    saudacaoComNome(this.agora, this.fuso, this.usuario()?.nome),
  );
  protected readonly dia = momento(this.agora).data;
  protected readonly paineis: PainelNaTela[] = PAINEIS.map((painel) => ({
    ...painel,
    estado: signal<EstadoDoPainel>('em-breve'),
  }));

  protected readonly conta = inject(AreasDaConta);
  /** Só os painéis das áreas ligadas. */
  protected readonly visiveis = computed(() =>
    this.paineis.filter((painel) => this.conta.ligadas()[painel.chave]),
  );
  private readonly agenda = inject(AgendaDoPeriodo);
  /** Sem Finanças, Tarefas e evento da Agenda, não há o que adicionar daqui. */
  protected readonly podeAdicionar = computed(() => {
    const ligadas = this.conta.ligadas();
    return ligadas.financas || ligadas.tarefas || (ligadas.agenda && this.agenda.conectada());
  });

  protected readonly lista = inject(ListaDeTarefas);
  private readonly tarefas = computed(() => [...this.lista.diarias(), ...this.lista.avulsas()]);
  /** A mesma contagem em "Feito hoje" e no painel, só de tarefas. */
  protected readonly total = computed(() => this.tarefas().length);
  protected readonly feitas = computed(
    () => this.tarefas().filter((tarefa) => tarefa.concluida).length,
  );

  private readonly cabecalho = viewChild.required(CabecalhoDeTela);
  private readonly adicionar = viewChild.required(AdicionarDeHoje);

  constructor() {
    // Área desligada não é consultada. `tarefas` e `agenda` são booleanos: só refazem ao mudar.
    const tarefasLigadas = computed(() => this.conta.ligadas().tarefas);
    const agendaLigada = computed(() => this.conta.ligadas().agenda);
    effect(() => {
      if (tarefasLigadas()) {
        untracked(() => this.lista.carregar());
      }
    });
    effect(() => {
      if (agendaLigada()) {
        untracked(() => this.agenda.abrir({ inicio: this.dia, fim: this.dia }));
      }
    });
    inject(AcaoDeAdicionar).usar((origem) => this.abrirAdicionar(origem), this.podeAdicionar);
  }

  protected abrirAdicionar(origem: HTMLElement): void {
    this.adicionar().abrir(origem);
  }

  protected focarTitulo(): void {
    this.cabecalho().focarTitulo();
  }
}
