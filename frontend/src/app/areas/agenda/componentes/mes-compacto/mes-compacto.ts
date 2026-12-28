import { Component, computed, input, output } from '@angular/core';
import { corDoEvento } from '../../dados/cores';
import type { Evento } from '../../dados/evento';
import { eventosDoDia } from '../../dados/organizar';
import { nomeDoDia, numeroDoDia } from '../../dados/periodo';

/** A visão Mês do celular: só os números, com um ponto por evento (até três). */
@Component({
  selector: 'app-mes-compacto',
  templateUrl: './mes-compacto.html',
  styleUrl: './mes-compacto.css',
})
export class MesCompacto {
  readonly dias = input.required<string[]>();
  readonly eventos = input.required<Evento[]>();
  readonly hoje = input.required<string>();
  readonly mes = input.required<string>();
  readonly escolhido = input.required<string>();
  readonly escolher = output<string>();

  protected readonly cabecalho = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
  protected readonly botoes = computed(() =>
    this.dias().map((data) => {
      const doDia = eventosDoDia(this.eventos(), data);
      const quantos = doDia.length === 1 ? '1 evento' : `${doDia.length} eventos`;
      return {
        data,
        numero: numeroDoDia(data),
        fora: !data.startsWith(this.mes()),
        nome: `${nomeDoDia(data)}, ${quantos}`,
        pontos: doDia.slice(0, 3).map(({ id, cor }) => ({ id, cor: corDoEvento(cor) })),
      };
    }),
  );
}
