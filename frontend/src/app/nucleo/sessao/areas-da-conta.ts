import { Injectable, computed, inject } from '@angular/core';
import { Observable, catchError, defer, map, tap, throwError } from 'rxjs';
import { AuthApi } from './auth-api';
import { Sessao } from './sessao';
import { AreasLigadas, CHAVES_DE_AREA } from './usuario';

const TODAS: AreasLigadas = { financas: true, treino: true, tarefas: true, agenda: true };

function iguais(a: AreasLigadas, b: AreasLigadas): boolean {
  return CHAVES_DE_AREA.every((chave) => a[chave] === b[chave]);
}

/**
 * Quais áreas a pessoa usa. É a única fonte de "área ligada": menu, Hoje, atalhos e rotas leem
 * daqui. Desligar só esconde; nada aqui toca nos dados das áreas.
 */
@Injectable({ providedIn: 'root' })
export class AreasDaConta {
  private readonly sessao = inject(Sessao);
  private readonly api = inject(AuthApi);

  /** Só muda de valor quando uma área muda, para quem observa não refazer o que já fez. */
  readonly ligadas = computed(() => this.sessao.usuario()?.areas ?? TODAS, { equal: iguais });
  readonly escolhidas = computed(() => this.sessao.usuario()?.areasEscolhidas ?? false);
  readonly nenhuma = computed(() => CHAVES_DE_AREA.every((chave) => !this.ligadas()[chave]));

  /**
   * Grava a escolha. A tela já reflete o novo estado enquanto o servidor responde; se ele
   * recusar, volta ao anterior e o erro segue para quem chamou.
   */
  salvar(areas: AreasLigadas): Observable<void> {
    return defer(() => {
      const antes = { areas: this.ligadas(), areasEscolhidas: this.escolhidas() };
      this.sessao.aplicarAreas({ ...antes, areas });
      return this.api.escolherAreas(areas).pipe(
        tap((escolha) => this.sessao.aplicarAreas(escolha)),
        catchError((erro: unknown) => {
          this.sessao.aplicarAreas(antes);
          return throwError(() => erro);
        }),
        map(() => undefined),
      );
    });
  }
}
