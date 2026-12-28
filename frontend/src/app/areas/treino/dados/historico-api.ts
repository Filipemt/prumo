import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { CargaDoTreino, Pagina, TreinoFeito } from './historico';

const URL = '/api/treino';

const antesDe = (antes: number | null) => ({
  params: (antes === null ? {} : { antes }) as Record<string, number>,
});

/** As leituras do histórico de treinos. */
@Injectable({ providedIn: 'root' })
export class HistoricoDeTreinoApi {
  private readonly http = inject(HttpClient);

  treinos(antes: number | null): Observable<Pagina<TreinoFeito>> {
    return this.http
      .get<{ treinos: TreinoFeito[]; proximo: number | null }>(`${URL}/historico`, antesDe(antes))
      .pipe(map(({ treinos, proximo }) => ({ itens: treinos, proximo })));
  }

  cargas(exercicioId: number, antes: number | null): Observable<Pagina<CargaDoTreino>> {
    return this.http
      .get<{ nome: string; cargas: CargaDoTreino[]; proximo: number | null }>(
        `${URL}/exercicios/${exercicioId}/cargas`,
        antesDe(antes),
      )
      .pipe(map(({ nome, cargas, proximo }) => ({ itens: cargas, proximo, nome })));
  }
}
