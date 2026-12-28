import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { Dia, Ficha, PedidoDeFicha, Semana } from './ficha';

const URL = '/api/treino';

/** As chamadas de fichas, exercícios e semana. O cabeçalho CSRF é posto pelo `HttpClient`. */
@Injectable({ providedIn: 'root' })
export class TreinoApi {
  private readonly http = inject(HttpClient);

  fichas(): Observable<Ficha[]> {
    return this.http.get<{ fichas: Ficha[] }>(`${URL}/fichas`).pipe(map((r) => r.fichas));
  }

  ficha(id: string): Observable<Ficha> {
    return this.http.get<Ficha>(`${URL}/fichas/${encodeURIComponent(id)}`);
  }

  /** Sem `id`, cria; com ele, substitui a ficha inteira. */
  salvar(id: string | undefined, pedido: PedidoDeFicha): Observable<Ficha> {
    return id
      ? this.http.put<Ficha>(`${URL}/fichas/${encodeURIComponent(id)}`, pedido)
      : this.http.post<Ficha>(`${URL}/fichas`, pedido);
  }

  excluir(id: number): Observable<unknown> {
    return this.http.delete(`${URL}/fichas/${id}`);
  }

  exercicios(trecho: string): Observable<string[]> {
    return this.http
      .get<{ exercicios: { nome: string }[] }>(`${URL}/exercicios`, { params: { trecho } })
      .pipe(map((r) => r.exercicios.map((exercicio) => exercicio.nome)));
  }

  semana(): Observable<Semana> {
    return this.http.get<Semana>(`${URL}/semana`);
  }

  /** `null` deixa o dia como descanso. */
  definirDia(dia: Dia, fichaId: number | null): Observable<Semana> {
    const url = `${URL}/semana/${dia}`;
    return fichaId === null
      ? this.http.delete<Semana>(url)
      : this.http.put<Semana>(url, { fichaId });
  }
}
