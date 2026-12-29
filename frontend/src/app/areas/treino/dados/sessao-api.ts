import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { Hoje, RegistroDeExercicio, Treino } from './sessao-de-treino';

const URL = '/api/treino';

/** As chamadas do treino do dia. */
@Injectable({ providedIn: 'root' })
export class SessaoApi {
  private readonly http = inject(HttpClient);

  hoje(): Observable<Hoje> {
    return this.http.get<Hoje>(`${URL}/hoje`);
  }

  iniciar(fichaId: number): Observable<Treino> {
    return this.http.post<Treino>(`${URL}/sessoes`, { fichaId });
  }

  registrar(sessao: number, posicao: number, registro: RegistroDeExercicio): Observable<Treino> {
    return this.http.put<Treino>(`${URL}/sessoes/${sessao}/exercicios/${posicao}`, registro);
  }

  concluir(sessao: number): Observable<Treino> {
    return this.http.post<Treino>(`${URL}/sessoes/${sessao}/conclusao`, null);
  }

  descartar(sessao: number): Observable<unknown> {
    return this.http.delete(`${URL}/sessoes/${sessao}`);
  }

  ultimaCarga(exercicioId: number): Observable<number | null> {
    return this.http
      .get<{ carga: number | null }>(`${URL}/exercicios/${exercicioId}/ultima-carga`)
      .pipe(map((r) => r.carga));
  }
}
