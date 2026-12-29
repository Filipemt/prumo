import { Observable, forkJoin, map, of } from 'rxjs';
import { Ficha } from './ficha';
import { SessaoApi } from './sessao-api';
import { FichaDeHoje } from './sessao-de-treino';

/** A API dá a última carga de um exercício por vez: uma chamada para cada um com peso. */
export function fichaComUltimaCarga(api: SessaoApi, ficha: Ficha): Observable<FichaDeHoje> {
  const comPeso = ficha.exercicios.filter((e) => !e.pesoDoCorpo).map((e) => e.exercicioId);
  const ids = [...new Set(comPeso)];
  const leitura = ids.length
    ? forkJoin(ids.map((id) => api.ultimaCarga(id).pipe(map((carga) => [id, carga] as const))))
    : of([]);
  return leitura.pipe(
    map((cargas) => {
      const porId = new Map<number, number | null>(cargas);
      const exercicios = ficha.exercicios.map((exercicio) => ({
        ...exercicio,
        ultimaCarga: porId.get(exercicio.exercicioId) ?? null,
      }));
      return { ...ficha, exercicios };
    }),
  );
}
