import { DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, catchError, of, switchMap } from 'rxjs';
import { Ficha } from './ficha';
import { fichaComUltimaCarga } from './ficha-com-ultima-carga';
import { SessaoApi } from './sessao-api';
import { FichaDeHoje } from './sessao-de-treino';

/**
 * A ficha escolhida no lugar da de hoje. A anterior continua até a última carga da nova chegar.
 * Só na construção do estado do treino.
 */
export class TrocaDeFicha {
  private readonly pedidas = new Subject<Ficha | null>();
  private readonly ficha = signal<FichaDeHoje | null>(null);
  private readonly busca = signal<'carregando' | 'erro' | null>(null);

  readonly escolhida = this.ficha.asReadonly();
  /** Se a ficha nova ainda está sendo buscada ou a busca falhou. */
  readonly andamento = this.busca.asReadonly();

  constructor() {
    const api = inject(SessaoApi);
    this.pedidas
      .pipe(
        // A escolha mais nova cancela a anterior.
        switchMap((ficha) =>
          ficha
            ? fichaComUltimaCarga(api, ficha).pipe(catchError(() => of('erro' as const)))
            : of(null),
        ),
        takeUntilDestroyed(inject(DestroyRef)),
      )
      .subscribe((resposta) => {
        if (resposta === 'erro') {
          this.busca.set('erro');
        } else if (resposta) {
          this.busca.set(null);
          this.ficha.set(resposta);
        }
      });
  }

  pedir(ficha: Ficha): void {
    this.busca.set('carregando');
    this.pedidas.next(ficha);
  }

  cancelar(): void {
    this.busca.set(null);
    this.pedidas.next(null);
  }

  esquecer(): void {
    this.cancelar();
    this.ficha.set(null);
  }

  /** A escolhida pode ter sido excluída em outro aparelho. */
  conferir(fichas: Ficha[]): void {
    const id = this.ficha()?.id;
    if (id && !fichas.some((ficha) => ficha.id === id)) {
      this.ficha.set(null);
    }
  }
}
