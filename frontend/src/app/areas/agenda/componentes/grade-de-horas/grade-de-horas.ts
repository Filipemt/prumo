import { Component, computed, input, output } from '@angular/core';
import { Evento as EventoNaTela } from '@componentes/evento/evento';
import { diaDaSemana } from '@nucleo/formato/datas';
import type { Evento } from '../../dados/evento';
import { relogio } from '../../dados/momento';
import { HorarioNoDia, faixas, horariosDoDia, naGrade } from '../../dados/organizar';
import { nomeDoDia, numeroDoDia } from '../../dados/periodo';

/** As horas que sempre aparecem; um evento fora delas estica a grade. */
const PRIMEIRA_HORA = 7;
const ULTIMA_HORA = 22;

/** As colunas por hora das visões Semana (7 dias) e Dia (1). */
@Component({
  selector: 'app-grade-de-horas',
  imports: [EventoNaTela],
  host: {
    '[class.semana]': 'dias().length > 1',
    '[style.--colunas]': 'dias().length',
  },
  templateUrl: './grade-de-horas.html',
  styleUrls: ['./grade-de-horas.css', './grade-de-horas.colunas.css'],
})
export class GradeDeHoras {
  readonly dias = input.required<string[]>();
  readonly eventos = input.required<Evento[]>();
  readonly hoje = input.required<string>();
  /** Minutos desde a meia-noite, para a linha do agora. */
  readonly agora = input.required<number>();
  /** O número do dia, no cabeçalho da semana, abre o dia. */
  readonly abrirDia = output<string>();

  protected readonly numero = numeroDoDia;
  protected readonly nome = (data: string) => `${diaDaSemana(data)}, ${nomeDoDia(data)}`;
  protected readonly curto = (data: string) => diaDaSemana(data).slice(0, 3);

  protected readonly barras = computed(() => faixas(this.eventos(), this.dias()));
  protected readonly colunas = computed(() =>
    this.dias().map((data) => ({ data, horarios: horariosDoDia(this.eventos(), data) })),
  );
  private readonly limites = computed(() => {
    const horarios = this.colunas().flatMap((coluna) => coluna.horarios);
    const primeira = Math.min(PRIMEIRA_HORA, ...horarios.map((h) => Math.floor(h.inicio / 60)));
    // O bloco curto ocupa mais que a duração: a última hora é a do fim desenhado.
    const ultima = Math.max(ULTIMA_HORA, ...horarios.map((h) => Math.ceil(naGrade(h).base / 60)));
    return { primeira, ultima };
  });
  protected readonly horas = computed(() => {
    const { primeira, ultima } = this.limites();
    return Array.from({ length: ultima - primeira + 1 }, (_, i) => ({
      texto: relogio((primeira + i) * 60),
      curta: relogio((primeira + i) * 60).slice(0, 2),
    }));
  });
  protected readonly intervalos = computed(() => this.horas().length - 1);

  /** A posição do agora na grade, em %; `null` quando hoje ou a hora não estão nela. */
  protected readonly linhaDoAgora = computed(() => {
    const posicao = this.posicao(this.agora());
    return this.dias().includes(this.hoje()) && posicao >= 0 && posicao <= 100 ? posicao : null;
  });
  protected readonly textoDoAgora = computed(() => relogio(this.agora()));

  protected estilo(horario: HorarioNoDia) {
    const { topo, base } = naGrade(horario);
    const { coluna, colunas } = horario;
    return {
      top: `${this.posicao(topo)}%`,
      height: `${this.posicao(base) - this.posicao(topo)}%`,
      left: `${(coluna / colunas) * 100}%`,
      width: `${100 / colunas}%`,
    };
  }

  private posicao(minutos: number): number {
    const { primeira, ultima } = this.limites();
    return ((minutos - primeira * 60) / ((ultima - primeira) * 60)) * 100;
  }
}
