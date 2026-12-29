import { Component, computed, effect, inject, input } from '@angular/core';
import { ConectarAgenda } from '@areas/agenda/componentes/conectar-agenda/conectar-agenda';
import { AgendaDoPeriodo } from '@areas/agenda/dados/agenda-do-periodo';
import { eventosDoDia } from '@areas/agenda/dados/organizar';
import { CabecalhoDoPainel } from '@componentes/cabecalho-do-painel/cabecalho-do-painel';
import { Esqueleto } from '@componentes/esqueleto/esqueleto';
import { Evento } from '@componentes/evento/evento';
import { ConteudoDoPainel, EstadoDoPainel } from '../conteudo-do-painel/conteudo-do-painel';
import { PainelNaTela } from '../../dados/paineis';

/** O painel "Agenda" de Hoje: os eventos do dia, só para ver, ou o convite a conectar. */
@Component({
  selector: 'app-painel-agenda',
  imports: [CabecalhoDoPainel, ConectarAgenda, ConteudoDoPainel, Esqueleto, Evento],
  templateUrl: './painel-agenda.html',
  styleUrl: './painel-agenda.css',
})
export class PainelAgenda {
  readonly painel = input.required<PainelNaTela>();
  /** `AAAA-MM-DD`, em São Paulo. */
  readonly dia = input.required<string>();

  protected readonly agenda = inject(AgendaDoPeriodo);
  protected readonly eventos = computed(() => eventosDoDia(this.agenda.eventos(), this.dia()));
  protected readonly quantos = computed(() => {
    const total = this.eventos().length;
    return total === 1 ? '1 evento' : `${total} eventos`;
  });
  protected readonly temContagem = computed(
    () => this.agenda.estado() === 'conteudo' && this.eventos().length > 0,
  );
  protected readonly esqueletos = [1, 2, 3];

  constructor() {
    effect(() => this.painel().estado.set(this.estadoDoPainel()));
  }

  private estadoDoPainel(): EstadoDoPainel {
    switch (this.agenda.estado()) {
      case 'carregando':
        return 'carregando';
      case 'erro':
        return { tentarDeNovo: () => this.agenda.tentarDeNovo() };
      case 'conteudo':
        return this.eventos().length > 0 ? 'conteudo' : 'vazio';
      // Sem conexão, o conteúdo do painel é o convite a conectar.
      default:
        return 'conteudo';
    }
  }
}
