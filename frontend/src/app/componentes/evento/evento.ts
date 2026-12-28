import { Component, computed, input } from '@angular/core';
import { corDoEvento } from '@areas/agenda/dados/cores';
import type { Evento as DadosDoEvento } from '@areas/agenda/dados/evento';
import { momento, relogio } from '@areas/agenda/dados/momento';
import { faixaDeHorario } from '@areas/agenda/dados/organizar';

/**
 * Componente do evento na Agenda. A "Forma" segue o lugar: `bloco` na grade de horas, `barra` na
 * faixa de dia todo, `linha` no mês do computador e `cartao` na lista do mês no celular.
 */
@Component({
  selector: 'app-evento',
  host: {
    '[class]': 'forma()',
    '[class.curto]': 'curto()',
    '[style.--cor-do-evento]': 'cor()',
  },
  templateUrl: './evento.html',
  styleUrl: './evento.css',
})
export class Evento {
  readonly evento = input.required<DadosDoEvento>();
  readonly forma = input.required<'bloco' | 'barra' | 'linha' | 'cartao'>();
  /** Menos de uma hora na grade: título e horário na mesma linha. */
  readonly curto = input(false);

  protected readonly cor = computed(() => corDoEvento(this.evento().cor));
  protected readonly horario = computed(() => faixaDeHorario(this.evento()));
  protected readonly comeco = computed(() => relogio(momento(this.evento().inicio).minutos));
}
