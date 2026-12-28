import {
  Component,
  ElementRef,
  afterRenderEffect,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { Campo } from '@componentes/campo/campo';
import { MolduraDoCampo } from '@componentes/moldura-do-campo/moldura-do-campo';
import { SugestoesDeExercicio } from '@componentes/sugestoes-de-exercicio/sugestoes-de-exercicio';
import { Subject, catchError, map, of, startWith, switchMap, timer } from 'rxjs';
import { TreinoApi } from '../../dados/treino-api';

/** `nomes` é `null` enquanto a consulta não respondeu, ou se ela falhou. */
interface Consulta {
  nomes: string[] | null;
  falhou: boolean;
}

/** Uma pausa na digitação antes de consultar. */
const ESPERA = 200;

const SEM_RESPOSTA: Consulta = { nomes: null, falhou: false };
const mesmo = (a: string, b: string) =>
  a.localeCompare(b, 'pt-BR', { sensitivity: 'accent' }) === 0;

/** O nome do exercício, com as sugestões dos já cadastrados: escolher um ou criar o digitado. */
@Component({
  selector: 'app-campo-de-exercicio',
  imports: [MolduraDoCampo, SugestoesDeExercicio],
  templateUrl: './campo-de-exercicio.html',
  styleUrls: ['../../../../componentes/campo/campo.css', './campo-de-exercicio.css'],
})
export class CampoDeExercicio extends Campo {
  private readonly api = inject(TreinoApi);
  private readonly trechos = new Subject<string>();
  private readonly consulta = toSignal(
    this.trechos.pipe(
      // Cada letra cancela a consulta anterior.
      switchMap((trecho) =>
        trecho
          ? timer(ESPERA).pipe(
              switchMap(() => this.api.exercicios(trecho)),
              map((nomes): Consulta => ({ nomes, falhou: false })),
              catchError(() => of({ nomes: null, falhou: true })),
              startWith(SEM_RESPOSTA),
            )
          : of(SEM_RESPOSTA),
      ),
      takeUntilDestroyed(),
    ),
    { initialValue: SEM_RESPOSTA },
  );
  private readonly digitando = signal(false);
  private readonly marcada = signal<number | null>(null);

  private readonly sugestoes = viewChild(SugestoesDeExercicio, { read: ElementRef });

  protected readonly lista = `${this.id}-sugestoes`;
  protected readonly nomes = computed(() => this.consulta().nomes ?? []);
  protected readonly criar = computed(() => {
    const { nomes, falhou } = this.consulta();
    const texto = this.valor().trim();
    const respondeu = nomes !== null || falhou;
    return respondeu && !nomes?.some((nome) => mesmo(nome, texto)) ? texto : null;
  });
  protected readonly aviso = computed(() =>
    this.consulta().falhou ? 'Não foi possível buscar as sugestões.' : '',
  );
  private readonly total = computed(() => this.nomes().length + (this.criar() ? 1 : 0));
  protected readonly aberta = computed(
    () => this.digitando() && !!this.valor().trim() && this.total() > 0,
  );
  /** A escolhida pelas setas; sem isso, o nome igual ao digitado ou o primeiro. */
  protected readonly ativa = computed(() => {
    const igual = this.nomes().findIndex((nome) => mesmo(nome, this.valor().trim()));
    return this.marcada() ?? Math.max(igual, 0);
  });

  constructor() {
    super();
    // No celular a lista abre atrás da barra inferior: a página rola até ela aparecer inteira.
    afterRenderEffect(() => {
      this.total();
      (this.sugestoes()?.nativeElement as HTMLElement | undefined)?.scrollIntoView?.({
        block: 'nearest',
      });
    });
  }

  protected digitar(evento: Event): void {
    const texto = (evento.target as HTMLInputElement).value;
    this.valor.set(texto);
    this.digitando.set(true);
    this.marcada.set(null);
    this.trechos.next(texto.trim());
  }

  protected teclar(evento: KeyboardEvent): void {
    if (evento.key === 'Enter') {
      // Enter num nome não salva a ficha.
      evento.preventDefault();
      if (this.aberta()) {
        this.escolher(this.ativa());
      }
    } else if (!this.aberta()) {
      return;
    } else if (evento.key === 'Escape') {
      evento.preventDefault();
      this.fechar();
    } else if (evento.key === 'ArrowDown' || evento.key === 'ArrowUp') {
      evento.preventDefault();
      const passo = evento.key === 'ArrowDown' ? 1 : -1;
      this.marcada.set((this.ativa() + passo + this.total()) % this.total());
    }
  }

  protected escolher(posicao: number): void {
    this.valor.set(this.nomes()[posicao] ?? this.valor().trim());
    this.fechar();
  }

  protected fechar(): void {
    this.digitando.set(false);
    this.marcada.set(null);
  }
}
