import { DestroyRef, computed, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable } from 'rxjs';
import { Pagina } from './historico';

/**
 * Uma lista paginada por cursor. Há no máximo um pedido em curso, e cada página é pedida pelo
 * cursor da anterior: juntar as respostas não repete nem salta itens. Cada lista tem a sua
 * instância, então a resposta de uma nunca cai em outra.
 */
export class PaginasPorCursor<T> {
  private readonly lido = signal<Pagina<T> | null>(null);
  private readonly emCurso = signal(false);
  private readonly falhou = signal(false);

  constructor(
    private readonly pedir: (antes: number | null) => Observable<Pagina<T>>,
    private readonly destruido: DestroyRef,
  ) {}

  readonly estado = computed(() => {
    const lido = this.lido();
    if (!lido) {
      return this.falhou() ? 'erro' : 'carregando';
    }
    return lido.itens.length ? 'conteudo' : 'vazio';
  });
  readonly itens = computed<T[]>(() => this.lido()?.itens ?? []);
  readonly temMais = computed(() => this.lido()?.proximo != null);
  readonly nome = computed(() => this.lido()?.nome);
  readonly carregandoMais = computed(() => !!this.lido() && this.emCurso());
  readonly falhouMais = computed(() => !!this.lido() && this.falhou());

  /** A primeira página. Já lida ou já pedida, não faz nada. */
  carregar(): void {
    if (!this.lido()) {
      this.ler(null, () => undefined);
    }
  }

  /** `aoChegar` recebe a posição do primeiro item novo. */
  carregarMais(aoChegar: (primeiroNovo: number) => void): void {
    const proximo = this.lido()?.proximo;
    if (proximo != null) {
      this.ler(proximo, aoChegar);
    }
  }

  private ler(antes: number | null, aoChegar: (primeiroNovo: number) => void): void {
    if (this.emCurso()) {
      return;
    }
    this.emCurso.set(true);
    this.falhou.set(false);
    this.pedir(antes)
      .pipe(takeUntilDestroyed(this.destruido))
      .subscribe({
        next: ({ itens, proximo, nome }) => {
          const anteriores = this.itens();
          this.emCurso.set(false);
          this.lido.set({ itens: [...anteriores, ...itens], proximo, nome });
          if (antes !== null) {
            aoChegar(anteriores.length);
          }
        },
        error: () => {
          this.emCurso.set(false);
          this.falhou.set(true);
        },
      });
  }
}
