import { Component, computed, input } from '@angular/core';
import { CabecalhoDoPainel } from '@componentes/cabecalho-do-painel/cabecalho-do-painel';
import { Evento as EventoNaTela } from '@componentes/evento/evento';
import { Painel } from '@componentes/painel/painel';
import { VazioCompacto } from '@componentes/vazio-compacto/vazio-compacto';
import { diaDaSemana } from '@nucleo/formato/datas';
import type { Evento } from '../../dados/evento';
import { momento, relogio } from '../../dados/momento';
import { ehDaFaixa, eventosDoDia } from '../../dados/organizar';
import { numeroDoDia } from '../../dados/periodo';

/** Os eventos do dia tocado no mês do celular. Em hoje, o agora separa o que já começou. */
@Component({
  selector: 'app-lista-do-dia',
  imports: [CabecalhoDoPainel, EventoNaTela, Painel, VazioCompacto],
  templateUrl: './lista-do-dia.html',
  styleUrl: './lista-do-dia.css',
})
export class ListaDoDia {
  readonly dia = input.required<string>();
  readonly eventos = input.required<Evento[]>();
  /** Minutos desde a meia-noite; `null` quando o dia não é hoje. */
  readonly agora = input.required<number | null>();

  protected readonly titulo = computed(
    () => `${diaDaSemana(this.dia())}, ${numeroDoDia(this.dia())}`,
  );
  protected readonly lista = computed(() => eventosDoDia(this.eventos(), this.dia()));
  protected readonly quantos = computed(() => {
    const total = this.lista().length;
    return total === 1 ? '1 evento' : `${total} eventos`;
  });
  /** O primeiro que ainda vai começar; -1 sem linha do agora. */
  protected readonly proximo = computed(() => {
    const agora = this.agora();
    if (agora === null) {
      return -1;
    }
    return this.lista().findIndex((evento) => {
      // Os da faixa ficam no topo, fora da linha do tempo, mesmo que comecem mais tarde.
      if (ehDaFaixa(evento)) {
        return false;
      }
      // Quem começou num dia anterior já passou, seja qual for a hora.
      const comeco = momento(evento.inicio);
      return comeco.data === this.dia() && comeco.minutos > agora;
    });
  });
  protected readonly textoDoAgora = computed(() => relogio(this.agora() ?? 0));
}
