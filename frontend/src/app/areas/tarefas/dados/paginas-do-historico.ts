import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { catchError, forkJoin, map, of } from 'rxjs';
import { hojeNoFuso } from '@nucleo/formato/datas';
import { FUSO } from '@nucleo/formato/fuso';
import { RELOGIO } from '@nucleo/formato/relogio';
import { DiaDoHistorico, PaginaDoHistorico } from './historico';
import { HistoricoApi } from './historico-api';
import { TarefasApi } from './tarefas-api';

interface Lido extends PaginaDoHistorico {
  hoje: string;
}

/**
 * Os dias já lidos do histórico. Não é global: a tela a declara em `providers`. Cada página é
 * pedida pelo cursor da anterior, então juntar as respostas não repete nem salta dias.
 */
@Injectable()
export class PaginasDoHistorico {
  private readonly api = inject(HistoricoApi);
  private readonly tarefasApi = inject(TarefasApi);
  private readonly relogio = inject(RELOGIO);
  private readonly fuso = inject(FUSO);
  private readonly destruido = inject(DestroyRef);

  private readonly lido = signal<Lido | null>(null);
  private readonly falhou = signal(false);
  private readonly maisEmCurso = signal(false);
  private readonly maisFalhou = signal(false);

  readonly estado = computed(() => {
    const lido = this.lido();
    if (!lido) {
      return this.falhou() ? 'erro' : 'carregando';
    }
    return lido.dias.length ? 'conteudo' : 'vazio';
  });
  readonly dias = computed<DiaDoHistorico[]>(() => this.lido()?.dias ?? []);
  readonly hoje = computed(() => this.lido()?.hoje ?? '');
  readonly temMais = computed(() => !!this.lido()?.proximo);
  readonly carregandoMais = this.maisEmCurso.asReadonly();
  readonly falhouMais = this.maisFalhou.asReadonly();

  carregar(): void {
    this.falhou.set(false);
    // O "hoje" é o do servidor; sem ele o histórico ainda se lê, com o dia pelo aparelho.
    const hoje = this.tarefasApi.doDia().pipe(
      map(({ dia }) => dia),
      catchError(() => of(hojeNoFuso(this.relogio(), this.fuso()))),
    );
    forkJoin({ pagina: this.api.pagina(null), hoje })
      .pipe(takeUntilDestroyed(this.destruido))
      .subscribe({
        next: ({ pagina, hoje }) => this.lido.set({ ...pagina, hoje }),
        error: () => this.falhou.set(true),
      });
  }

  /** `aoChegar` recebe a posição do primeiro dia novo. */
  carregarMais(aoChegar: (primeiroNovo: number) => void): void {
    const lido = this.lido();
    if (!lido?.proximo || this.maisEmCurso()) {
      return;
    }
    this.maisEmCurso.set(true);
    this.maisFalhou.set(false);
    this.api
      .pagina(lido.proximo)
      .pipe(takeUntilDestroyed(this.destruido))
      .subscribe({
        next: ({ dias, proximo }) => {
          this.maisEmCurso.set(false);
          this.lido.set({ ...lido, dias: [...lido.dias, ...dias], proximo });
          aoChegar(lido.dias.length);
        },
        error: () => {
          this.maisEmCurso.set(false);
          this.maisFalhou.set(true);
        },
      });
  }
}
