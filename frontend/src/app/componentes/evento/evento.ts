import { Component, computed, input } from '@angular/core';
import { corDoEvento } from '@areas/agenda/dados/cores';
import type { Evento as DadosDoEvento } from '@areas/agenda/dados/evento';
import { momento, relogio } from '@areas/agenda/dados/momento';
import { diasDoEvento, faixaDeHorario } from '@areas/agenda/dados/organizar';
import { nomeDoDia } from '@areas/agenda/dados/periodo';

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
  /** Na forma `linha`, o dia da célula. */
  readonly dia = input<string>();

  /** O Google aceita evento sem título, que a API entrega vazio. */
  protected readonly titulo = computed(() => this.evento().titulo.trim() || '(Sem título)');
  protected readonly cor = computed(() => corDoEvento(this.evento().cor));
  protected readonly horario = computed(() => faixaDeHorario(this.evento()));
  /** No dia seguinte ao começo, quem vira a noite começa às 00:00, como na grade. */
  protected readonly comeco = computed(() => {
    const { data, minutos } = momento(this.evento().inicio);
    const dia = this.dia();
    return relogio(dia && data < dia ? 0 : minutos);
  });
  /** Na `barra` e na `linha` o dia só se vê pela posição: o leitor de tela precisa ouvi-lo. */
  protected readonly quando = computed(() => {
    if (this.forma() === 'linha') {
      const dia = this.dia();
      return dia ? `, ${nomeDoDia(dia)}` : '';
    }
    const { primeiro, ultimo } = diasDoEvento(this.evento());
    return primeiro === ultimo
      ? `, ${nomeDoDia(primeiro)}`
      : `, de ${nomeDoDia(primeiro)} a ${nomeDoDia(ultimo)}`;
  });
}
