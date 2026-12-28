import { Component, ElementRef, computed, inject, input } from '@angular/core';
import { corDoEvento } from '@areas/agenda/dados/cores';
import type { Evento as DadosDoEvento } from '@areas/agenda/dados/evento';
import { EventoAberto } from '@areas/agenda/dados/evento-aberto';
import { momento, relogio } from '@areas/agenda/dados/momento';
import { diasDoEvento, faixaDeHorario } from '@areas/agenda/dados/organizar';
import { nomeDoDia } from '@areas/agenda/dados/periodo';

/**
 * Componente do evento na Agenda. A "Forma" segue o lugar: `bloco` na grade de horas, `barra` na
 * faixa de dia todo, `linha` no mês do computador e `cartao` na lista do mês no celular. Na Agenda,
 * é um botão que abre o detalhe; onde não há detalhe a abrir, como em Hoje, é só texto.
 */
@Component({
  selector: 'app-evento',
  host: {
    '[class]': 'forma()',
    '[class.curto]': 'curto()',
    '[style.--cor-do-evento]': 'cor()',
    '[attr.role]': "abrivel ? 'button' : null",
    '[attr.tabindex]': 'abrivel ? 0 : null',
    '(click)': 'abrir()',
    '(keydown.enter)': 'teclar($event)',
    '(keydown.space)': 'teclar($event)',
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

  private readonly folha = inject(EventoAberto, { optional: true });
  private readonly elemento = inject<ElementRef<HTMLElement>>(ElementRef);
  protected readonly abrivel = this.folha !== null;

  protected abrir(): void {
    this.folha?.ver(this.evento(), this.elemento.nativeElement);
  }

  protected teclar(evento: Event): void {
    // Sem isto a barra de espaço rola a página.
    evento.preventDefault();
    this.abrir();
  }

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
