import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import type { SituacaoDaAgenda } from './conexao';
import type { Evento } from './evento';
import type { Periodo } from './periodo';

/** As chamadas de leitura da Agenda. Os tokens do Google ficam no backend. */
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
}
