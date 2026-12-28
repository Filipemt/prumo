import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { PaginaDoHistorico } from './historico';

@Injectable({ providedIn: 'root' })
export class HistoricoApi {
  private readonly http = inject(HttpClient);

  /** `antes` é exclusivo: só vêm dias anteriores a ele. */
  pagina(antes: string | null): Observable<PaginaDoHistorico> {
    return this.http.get<PaginaDoHistorico>('/api/tarefas/historico', {
      params: antes ? { antes } : {},
    });
  }
}
