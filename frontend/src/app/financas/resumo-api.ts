import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Resumo } from './resumo';

@Injectable({ providedIn: 'root' })
export class ResumoApi {
  private readonly http = inject(HttpClient);

  /** Sem `mes`, quem decide qual é o mês atual é o backend. */
  doMes(mes?: string): Observable<Resumo> {
    return this.http.get<Resumo>('/api/financas/resumo', { params: mes ? { mes } : {} });
  }
}
