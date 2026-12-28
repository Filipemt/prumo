import { Component, computed, input, output } from '@angular/core';
import { diaDaSemana } from '@nucleo/formato/datas';
import type { Evento } from '../../dados/evento';
import { eventosDoDia } from '../../dados/organizar';
import { nomeDoDia, numeroDoDia } from '../../dados/periodo';

/** Os sete dias sobre a visão Dia, com um ponto nos que têm evento. */
@Component({
  selector: 'app-faixa-da-semana',
  host: { role: 'group', 'aria-label': 'Dias da semana' },
  templateUrl: './faixa-da-semana.html',
  styleUrl: './faixa-da-semana.css',
})
export class FaixaDaSemana {
  readonly dias = input.required<string[]>();
  readonly eventos = input.required<Evento[]>();
  readonly escolhido = input.required<string>();
  readonly escolher = output<string>();

  protected readonly botoes = computed(() =>
    this.dias().map((data) => {
      const quantos = eventosDoDia(this.eventos(), data).length;
      return {
        data,
        inicial: diaDaSemana(data)[0],
        numero: numeroDoDia(data),
        nome: `${nomeDoDia(data)}, ${quantos === 1 ? '1 evento' : `${quantos} eventos`}`,
        quantos,
      };
    }),
  );
}
