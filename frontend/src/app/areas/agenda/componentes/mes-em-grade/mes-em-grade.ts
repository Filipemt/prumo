import { Component, computed, input, output } from '@angular/core';
import { Evento as EventoNaTela } from '@componentes/evento/evento';
import type { Evento } from '../../dados/evento';
import { linhasDoMes } from '../../dados/organizar';
import { nomeDoDia, numeroDoDia } from '../../dados/periodo';

/** A visão Mês do computador: uma linha por semana, com os eventos dentro de cada dia. */
@Component({
  selector: 'app-mes-em-grade',
  imports: [EventoNaTela],
  templateUrl: './mes-em-grade.html',
  styleUrl: './mes-em-grade.css',
})
export class MesEmGrade {
  readonly dias = input.required<string[]>();
  readonly eventos = input.required<Evento[]>();
  readonly hoje = input.required<string>();
  /** `AAAA-MM` do título; os dias de fora ficam apagados. */
  readonly mes = input.required<string>();
  readonly abrirDia = output<string>();

  protected readonly cabecalho = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
  protected readonly nome = nomeDoDia;
  protected readonly semanas = computed(() => {
    const dias = this.dias();
    return Array.from({ length: dias.length / 7 }, (_, i) => {
      const daSemana = dias.slice(i * 7, i * 7 + 7);
      const { barras, horarios, ocultos } = linhasDoMes(this.eventos(), daSemana);
      return {
        chave: daSemana[0],
        barras,
        dias: daSemana.map((data, coluna) => ({
          data,
          numero: numeroDoDia(data),
          fora: !data.startsWith(this.mes()),
          horarios: horarios[coluna],
          ocultos: ocultos[coluna],
        })),
      };
    });
  });
}
