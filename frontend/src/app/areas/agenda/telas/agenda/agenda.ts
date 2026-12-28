import { Component, DestroyRef, OnInit, computed, inject, input, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Alerta, Aviso } from '@componentes/alerta/alerta';
import { Botao } from '@componentes/botao/botao';
import { CabecalhoDeTela } from '@componentes/cabecalho-de-tela/cabecalho-de-tela';
import { EstadoDeErro } from '@componentes/estado-de-erro/estado-de-erro';
import { Painel } from '@componentes/painel/painel';
import { SeletorDeVisao } from '@componentes/seletor-de-visao/seletor-de-visao';
import { TrocaDeMes } from '@componentes/troca-de-mes/troca-de-mes';
import { VazioCompacto } from '@componentes/vazio-compacto/vazio-compacto';
import { AREAS } from '@estrutura/areas';
import { RELOGIO } from '@nucleo/formato/relogio';
import { TELA_DE_COMPUTADOR } from '@nucleo/tela-larga/tela-larga';
import { CarregandoAgenda } from '../../componentes/carregando-agenda/carregando-agenda';
import { ConectarAgenda } from '../../componentes/conectar-agenda/conectar-agenda';
import { FaixaDaSemana } from '../../componentes/faixa-da-semana/faixa-da-semana';
import { GradeDeHoras } from '../../componentes/grade-de-horas/grade-de-horas';
import { ListaDoDia } from '../../componentes/lista-do-dia/lista-do-dia';
import { MesCompacto } from '../../componentes/mes-compacto/mes-compacto';
import { MesEmGrade } from '../../componentes/mes-em-grade/mes-em-grade';
import { AgendaDoPeriodo } from '../../dados/agenda-do-periodo';
import { avisoDaConexao } from '../../dados/conexao';
import { momento } from '../../dados/momento';
import { eventosDoDia } from '../../dados/organizar';
import {
  Visao,
  diasDe,
  periodoDaVisao,
  rotuloDoPeriodo,
  tituloDoPeriodo,
  vizinha,
} from '../../dados/periodo';

const NOMES_DA_TROCA = {
  dia: { grupo: 'Trocar de dia', anterior: 'Dia anterior', proximo: 'Próximo dia' },
  semana: { grupo: 'Trocar de semana', anterior: 'Semana anterior', proximo: 'Próxima semana' },
  mes: { grupo: 'Trocar de mês', anterior: 'Mês anterior', proximo: 'Próximo mês' },
};

const VAZIOS = {
  dia: 'Nenhum evento neste dia',
  semana: 'Nenhum evento nesta semana',
  mes: 'Nenhum evento neste mês',
};

/** Conectar o Google Agenda e ver os eventos por dia, semana e mês. */
@Component({
  selector: 'app-agenda',
  imports: [
    Alerta,
    Botao,
    CabecalhoDeTela,
    CarregandoAgenda,
    ConectarAgenda,
    EstadoDeErro,
    FaixaDaSemana,
    GradeDeHoras,
    ListaDoDia,
    MesCompacto,
    MesEmGrade,
    Painel,
    SeletorDeVisao,
    TrocaDeMes,
    VazioCompacto,
  ],
  providers: [AgendaDoPeriodo],
  templateUrl: './agenda.html',
  styleUrl: './agenda.css',
})
export class Agenda implements OnInit {
  /** O `?conexao=` com que o backend devolve do Google. */
  readonly conexao = input<string>();

  protected readonly agenda = inject(AgendaDoPeriodo);
  protected readonly computador = inject(TELA_DE_COMPUTADOR);
  private readonly relogio = inject(RELOGIO);
  private readonly router = inject(Router);

  protected readonly visao = signal<Visao>('semana');
  private readonly instante = signal(momento(this.relogio()));
  protected readonly hoje = computed(() => this.instante().data);
  protected readonly agora = computed(() => this.instante().minutos);
  /** O dia que as visões tomam por referência. */
  protected readonly dia = signal(this.hoje());
  protected readonly aviso = signal<Aviso | null>(null);

  protected readonly mes = computed(() => this.dia().slice(0, 7));
  protected readonly dias = computed(() => diasDe(periodoDaVisao(this.visao(), this.dia())));
  protected readonly titulo = computed(() =>
    this.agenda.conectada() ? tituloDoPeriodo(this.visao(), this.dia()) : AREAS.agenda.titulo,
  );
  protected readonly rotulo = computed(() =>
    this.agenda.conectada()
      ? rotuloDoPeriodo(this.visao(), this.dia(), this.hoje())
      : 'Google Agenda',
  );
  protected readonly troca = computed(() => NOMES_DA_TROCA[this.visao()]);
  protected readonly anuncio = computed(() => {
    const estado = this.agenda.estado();
    if (estado === 'carregando') {
      return 'Carregando Agenda';
    }
    return estado === 'conteudo' ? 'Agenda carregada' : '';
  });
  /** A mensagem de período sem evento; `null` quando há algum. */
  protected readonly vazio = computed(() => {
    const eventos = this.agenda.eventos();
    const visao = this.visao();
    const dias =
      visao === 'dia'
        ? [this.dia()]
        : this.dias().filter((data) => visao === 'semana' || data.startsWith(this.mes()));
    return dias.some((data) => eventosDoDia(eventos, data).length > 0) ? null : VAZIOS[visao];
  });

  constructor() {
    const relogio = setInterval(() => this.instante.set(momento(this.relogio())), 60_000);
    inject(DestroyRef).onDestroy(() => clearInterval(relogio));
  }

  ngOnInit(): void {
    this.aviso.set(avisoDaConexao(this.conexao()));
    if (this.conexao() !== undefined) {
      // Recarregar a página não deve repetir o aviso.
      void this.router.navigateByUrl(`/${AREAS.agenda.caminho}`, { replaceUrl: true });
    }
    this.agenda.abrir(periodoDaVisao(this.visao(), this.dia()));
  }

  protected ir(visao: Visao, dia: string): void {
    this.visao.set(visao);
    this.dia.set(dia);
    this.agenda.mostrar(periodoDaVisao(visao, dia));
  }

  protected trocar(passos: 1 | -1): void {
    const destino = vizinha(this.visao(), this.dia(), passos);
    // No mês de hoje, o dia escolhido é hoje, não o dia 1.
    const voltouAoMes = this.visao() === 'mes' && this.hoje().startsWith(destino.slice(0, 7));
    this.ir(this.visao(), voltouAoMes ? this.hoje() : destino);
  }
}
