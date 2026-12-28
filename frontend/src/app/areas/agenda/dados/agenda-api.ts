import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import type { SituacaoDaAgenda } from './conexao';
import type { Alcance, Evento, PedidoDeEvento } from './evento';
import type { Periodo } from './periodo';

const urlDoEvento = (id: string) => `/api/agenda/eventos/${encodeURIComponent(id)}`;

const parametros = (alcance: Alcance | null): Record<string, string> =>
  alcance ? { alcance } : {};

/** As chamadas da Agenda. Os tokens do Google ficam no backend. */
@Injectable({ providedIn: 'root' })
export class AgendaApi {
  private readonly http = inject(HttpClient);

  situacao(): Observable<SituacaoDaAgenda> {
    return this.http
      .get<{ situacao: SituacaoDaAgenda }>('/api/conta/agenda')
      .pipe(map((resposta) => resposta.situacao));
  }

  /** As duas datas entram no período. */
  eventos({ inicio, fim }: Periodo): Observable<Evento[]> {
    return this.http
      .get<{ eventos: Evento[] }>('/api/agenda/eventos', { params: { inicio, fim } })
      .pipe(map((resposta) => resposta.eventos));
  }

  criar(pedido: PedidoDeEvento): Observable<Evento> {
    return this.http.post<Evento>('/api/agenda/eventos', pedido);
  }

  /** `alcance` é obrigatório quando o evento é repetido. */
  editar(id: string, pedido: PedidoDeEvento, alcance: Alcance | null): Observable<Evento> {
    return this.http.put<Evento>(urlDoEvento(id), pedido, { params: parametros(alcance) });
  }

  excluir(id: string, alcance: Alcance | null): Observable<void> {
    return this.http.delete<void>(urlDoEvento(id), { params: parametros(alcance) });
  }
}
