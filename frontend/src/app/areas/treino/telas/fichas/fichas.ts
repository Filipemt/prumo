import {
  Component,
  DestroyRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { Botao } from '@componentes/botao/botao';
import { BotaoIcone } from '@componentes/botao-icone/botao-icone';
import { CabecalhoDeTela } from '@componentes/cabecalho-de-tela/cabecalho-de-tela';
import { CabecalhoDoPainel } from '@componentes/cabecalho-do-painel/cabecalho-do-painel';
import { DiaDaSemana as LinhaDoDia } from '@componentes/dia-da-semana/dia-da-semana';
import { EstadoDeErro } from '@componentes/estado-de-erro/estado-de-erro';
import { EstadoVazio } from '@componentes/estado-vazio/estado-vazio';
import { Icone } from '@componentes/icone/icone';
import { ItemDeFicha } from '@componentes/item-de-ficha/item-de-ficha';
import { Link } from '@componentes/link/link';
import { Painel } from '@componentes/painel/painel';
import { RELOGIO } from '@nucleo/formato/relogio';
import { Subject, catchError, forkJoin, of, switchMap } from 'rxjs';
import { CarregandoFichas } from '../../componentes/carregando-fichas/carregando-fichas';
import { FolhaDoDia } from '../../componentes/folha-do-dia/folha-do-dia';
import { DiaDaSemana, Ficha, Semana } from '../../dados/ficha';
import {
  diaDeHoje,
  diasDaFicha,
  emLista,
  nomeDoDia,
  quantidadeDeExercicios,
  siglaDoDia,
} from '../../dados/textos';
import { TreinoApi } from '../../dados/treino-api';

interface Dados {
  fichas: Ficha[];
  semana: Semana;
}

/** A semana e as fichas. */
@Component({
  selector: 'app-fichas',
  imports: [
    Botao,
    BotaoIcone,
    CabecalhoDeTela,
    CabecalhoDoPainel,
    CarregandoFichas,
    EstadoDeErro,
    EstadoVazio,
    FolhaDoDia,
    Icone,
    ItemDeFicha,
    Link,
    LinhaDoDia,
    Painel,
    RouterLink,
  ],
  templateUrl: './fichas.html',
  styleUrl: './fichas.css',
})
export class Fichas {
  private readonly api = inject(TreinoApi);
  private readonly injetor = inject(Injector);
  private readonly hoje = diaDeHoje(inject(RELOGIO)());
  private readonly leituras = new Subject<void>();

  protected readonly dados = signal<Dados | null>(null);
  protected readonly falhou = signal(false);
  protected readonly estado = computed(() =>
    this.dados() ? 'conteudo' : this.falhou() ? 'erro' : 'carregando',
  );
  protected readonly anuncio = computed(
    () =>
      ({ carregando: 'Carregando Fichas', conteudo: 'Fichas carregadas', erro: '' })[this.estado()],
  );
  protected readonly escolhendo = signal<{ dia: DiaDaSemana; origem: HTMLElement } | null>(null);

  protected readonly dias = computed(() => {
    const { fichas, semana } = this.dados()!;
    return semana.dias.map((dia) => ({
      dia,
      sigla: siglaDoDia(dia.dia),
      nome: nomeDoDia(dia.dia),
      ficha: dia.ficha?.nome ?? null,
      descricao: fichas.find((ficha) => ficha.id === dia.ficha?.id)?.descricao ?? null,
      hoje: dia.dia === this.hoje,
    }));
  });
  protected readonly itens = computed(() => {
    const { fichas, semana } = this.dados()!;
    return fichas.map((ficha) => ({
      id: ficha.id,
      nome: ficha.nome,
      descricao: ficha.descricao,
      quantidade: quantidadeDeExercicios(ficha.exercicios.length),
      dias: emLista(diasDaFicha(semana, ficha.id)),
    }));
  });

  constructor() {
    this.leituras
      .pipe(
        switchMap(() =>
          forkJoin({ fichas: this.api.fichas(), semana: this.api.semana() }).pipe(
            catchError(() => of(null)),
          ),
        ),
        takeUntilDestroyed(inject(DestroyRef)),
      )
      .subscribe((dados) => {
        this.falhou.set(!dados);
        if (dados) {
          this.dados.set(dados);
        }
      });
    this.carregar();
  }

  protected carregar(): void {
    this.falhou.set(false);
    this.leituras.next();
  }

  protected gravar(semana: Semana): void {
    this.dados.update((dados) => dados && { ...dados, semana });
    this.fechar();
  }

  /** O foco volta à linha do dia que abriu a folha. */
  protected fechar(): void {
    const { origem } = this.escolhendo()!;
    this.escolhendo.set(null);
    afterNextRender(() => origem.focus(), { injector: this.injetor });
  }
}
