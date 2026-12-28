import { Injectable, signal } from '@angular/core';
import type { Evento } from './evento';

interface Aberto {
  /** `null` para criar um novo. */
  evento: Evento | null;
  editando: boolean;
  /** Quem abriu, para o foco voltar. */
  origem: HTMLElement;
}

/** O que acabou numa folha de evento. */
export interface Desfecho {
  /** Anunciada ao leitor de tela; vazia quando nada foi gravado. */
  mensagem: string;
  /** Algo mudou, ou pode ter mudado, no Google. */
  recarregar: boolean;
}

/**
 * A folha aberta sobre a Agenda: detalhe ou formulário. A tela a declara em `providers`, e os
 * eventos desenhados nas visões a pedem daqui.
 */
@Injectable()
export class EventoAberto {
  private readonly estado = signal<Aberto | null>(null);
  readonly aberto = this.estado.asReadonly();

  ver(evento: Evento, origem: HTMLElement): void {
    this.estado.set({ evento, editando: false, origem });
  }

  novo(origem: HTMLElement): void {
    this.estado.set({ evento: null, editando: true, origem });
  }

  editar(): void {
    this.estado.update((aberto) => aberto && { ...aberto, editando: true });
  }

  /** Devolve quem tinha aberto a folha. */
  fechar(): HTMLElement | undefined {
    const origem = this.estado()?.origem;
    this.estado.set(null);
    return origem;
  }
}
