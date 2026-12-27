import {
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  input,
  linkedSignal,
  signal,
  viewChild,
} from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { EMPTY, Observable, catchError, map, of, switchMap, tap, throwError } from 'rxjs';
import { Alerta } from '../componentes/alerta';
import { Botao } from '../componentes/botao';
import { CabecalhoDeTela } from '../componentes/cabecalho-de-tela';
import { CabecalhoDoPainel } from '../componentes/cabecalho-do-painel';
import { EstadoDeErro } from '../componentes/estado-de-erro';
import { EstadoVazio } from '../componentes/estado-vazio';
import { LinhaDeLancamento } from '../componentes/linha-de-lancamento';
import { Link } from '../componentes/link';
import { Painel } from '../componentes/painel';
import { AcaoDeAdicionar } from '../estrutura/acao-de-adicionar';
import { diaPorExtenso, ehMes, nomeDoMes, tituloDoMes } from '../formato/datas';
import { CarregandoLancamentos } from './carregando-lancamentos';
import { EnviosFalhos } from './envios-falhos';
import { FolhaDoLancamento } from './folha-do-lancamento';
import { FormularioDoLancamento } from './formulario-do-lancamento';
import { naTela } from './lancamento-na-tela';
import { LancamentosApi } from './lancamentos-api';
import { TrechoDoMes, lerPaginas } from './paginas-do-mes';
import { ResumoApi } from './resumo-api';

interface Consulta {
  /** Ausente quando o endereço não diz o mês. */
  mes: string | undefined;
  paginas: number;
  tentativa: number;
  versao: number;
}

interface Lista extends TrechoDoMes {
  mes: string | undefined;
  paginas: number;
  versao: number;
}

const LINHAS = 'li[appLinhaDeLancamento] button';

/** Todos os lançamentos do mês, por dia. O mês fica no endereço, como em Finanças. */
@Component({
  selector: 'app-lancamentos-do-mes',
  imports: [
    Alerta,
    Botao,
    CabecalhoDeTela,
    CabecalhoDoPainel,
    CarregandoLancamentos,
    EnviosFalhos,
    EstadoDeErro,
    EstadoVazio,
    FormularioDoLancamento,
    LinhaDeLancamento,
    Link,
    Painel,
    RouterLink,
  ],
  templateUrl: './lancamentos-do-mes.html',
  styleUrl: './lancamentos-do-mes.css',
})
export class LancamentosDoMes {
  private readonly api = inject(LancamentosApi);
  private readonly resumoApi = inject(ResumoApi);
  private readonly router = inject(Router);
  private readonly rota = inject(ActivatedRoute);
  private readonly elemento = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injetor = inject(Injector);
  private readonly cabecalho = viewChild.required(CabecalhoDeTela);

  /** Parâmetro do endereço; sem ele, a API diz qual é o mês atual e ele é posto ali. */
  readonly mes = input<string>();

  /** O relógio do aparelho não opina: mês futuro é o que a API recusar. */
  protected readonly mesDaTela = computed(() => {
    const mes = this.mes();
    return ehMes(mes) && mes >= '1900-01' ? mes : undefined;
  });
  protected readonly parametros = computed(() => ({ mes: this.mesDaTela() }));

  /** Quantas páginas a tela quer mostrar; volta a uma quando o mês muda. */
  private readonly paginas = linkedSignal({ source: this.mesDaTela, computation: () => 1 });
  private readonly tentativa = signal(0);
  private readonly consulta = computed<Consulta>(() => ({
    mes: this.mesDaTela(),
    paginas: this.paginas(),
    tentativa: this.tentativa(),
    versao: this.api.versao(),
  }));

  /** O que está na tela. */
  private readonly lista = signal<Lista | null>(null);
  private readonly respondida = signal<Consulta | null>(null);
  private readonly falha = signal<'tela' | 'mais' | null>(null);

  private readonly pendente = computed(() => this.respondida() !== this.consulta());
  private readonly doMes = computed(() => {
    const lista = this.lista();
    return lista?.mes === this.mesDaTela() ? lista : null;
  });

  protected readonly estado = computed(() => {
    const lista = this.doMes();
    if (lista) {
      return lista.itens.length ? 'conteudo' : 'vazio';
    }
    return !this.pendente() && this.falha() === 'tela' ? 'erro' : 'carregando';
  });
  protected readonly temMais = computed(() => this.doMes()?.temMais ?? false);
  protected readonly carregandoMais = computed(
    () => this.pendente() && this.paginas() > (this.doMes()?.paginas ?? Infinity),
  );
  protected readonly falhouMais = computed(() => !this.pendente() && this.falha() === 'mais');

  /** Um grupo por dia, mesmo que o dia venha partido entre duas páginas. */
  protected readonly dias = computed(() => {
    const dias: { data: string; titulo: string; linhas: ReturnType<typeof naTela>[] }[] = [];
    for (const item of this.doMes()?.itens ?? []) {
      if (dias.at(-1)?.data !== item.data) {
        dias.push({ data: item.data, titulo: diaPorExtenso(item.data), linhas: [] });
      }
      dias.at(-1)!.linhas.push(naTela(item, { semData: true }));
    }
    return dias;
  });

  protected readonly titulo = computed(() => {
    const mes = this.mesDaTela();
    return mes ? tituloDoMes(mes) : 'Lançamentos';
  });
  protected readonly nomeDoMes = computed(() => {
    const mes = this.mesDaTela();
    return mes ? nomeDoMes(mes) : '';
  });
  protected readonly anuncio = computed(() => {
    if (this.carregandoMais()) {
      return 'Carregando mais lançamentos';
    }
    switch (this.estado()) {
      case 'carregando':
        return `Carregando ${this.titulo()}`;
      case 'erro':
        return '';
      default:
        return `${this.titulo()} carregado`;
    }
  });

  /** Posição da linha que abriu o formulário: é para onde o foco volta se ela sair do lugar. */
  private linha = -1;
  protected readonly folha = new FolhaDoLancamento(this.mesDaTela, () => this.focarLinha());

  /** Uma troca de mês recusado por abertura: se a API recusar o que ela mesma informa, é erro. */
  private trocouOMes = false;

  constructor() {
    inject(AcaoDeAdicionar).usar((origem) => this.abrir(null, origem));

    // Um pedido novo cancela o anterior.
    toObservable(this.consulta)
      .pipe(
        tap(({ mes }) => {
          // A lista de outro mês não serve nem se a pessoa voltar a ele antes da resposta.
          if (this.lista()?.mes !== mes) {
            this.lista.set(null);
          }
        }),
        switchMap((consulta) =>
          this.ler(consulta).pipe(
            map((trecho) => ({ consulta, trecho })),
            catchError(() => of({ consulta, trecho: null })),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe(({ consulta, trecho }) => this.receber(consulta, trecho));
  }

  protected abrir(...[lancamento, origem]: Parameters<FolhaDoLancamento['abrir']>): void {
    this.linha = [...this.elemento.nativeElement.querySelectorAll(LINHAS)].indexOf(origem);
    this.folha.abrir(lancamento, origem);
  }

  protected carregarMais(): void {
    const lista = this.doMes();
    if (!lista || this.carregandoMais()) {
      return;
    }
    // Depois de uma falha as páginas pedidas já são essas; a tentativa é o que muda.
    if (this.paginas() === lista.paginas + 1) {
      this.tentativa.update((tentativa) => tentativa + 1);
    } else {
      this.paginas.set(lista.paginas + 1);
    }
  }

  protected tentarDeNovo(): void {
    // O botão some ao recarregar; sem isto o foco cairia no início da página.
    this.focarTitulo();
    this.tentativa.update((tentativa) => tentativa + 1);
  }

  protected focarTitulo(): void {
    this.cabecalho().focarTitulo();
  }

  /** Quando o endereço muda no meio da leitura, ela termina sem nada a mostrar. */
  private ler({ mes, paginas }: Consulta): Observable<TrechoDoMes> {
    if (!mes) {
      return this.resumoApi.doMes().pipe(
        tap(({ mesAtual }) => this.irPara(mesAtual)),
        switchMap(() => EMPTY),
      );
    }
    return lerPaginas(this.api, mes, paginas).pipe(
      switchMap((trecho) => {
        if (trecho.itens.length) {
          return of(trecho);
        }
        // A linha do último excluído não espera o resumo para sair.
        this.lista.set(null);
        return this.confirmarMes(mes, trecho);
      }),
    );
  }

  /** A listagem aceita mês futuro, sempre vazio; quem o recusa é o resumo. */
  private confirmarMes(mes: string, vazio: TrechoDoMes): Observable<TrechoDoMes> {
    return this.resumoApi.doMes(mes).pipe(
      map(() => vazio),
      catchError((erro: HttpErrorResponse) => {
        if (erro.status !== 400) {
          return of(vazio);
        }
        if (this.trocouOMes) {
          return throwError(() => erro);
        }
        this.trocouOMes = true;
        this.irPara(undefined);
        return EMPTY;
      }),
    );
  }

  private irPara(mes: string | undefined): void {
    void this.router.navigate([], {
      relativeTo: this.rota,
      queryParams: { mes: mes ?? null },
      replaceUrl: true,
    });
  }

  private receber(consulta: Consulta, trecho: TrechoDoMes | null): void {
    const anterior = this.lista();
    const eraMais =
      !!anterior &&
      anterior.mes === consulta.mes &&
      anterior.versao === consulta.versao &&
      consulta.paginas > anterior.paginas;
    this.respondida.set(consulta);
    this.folha.reporFocoPerdido();
    if (trecho) {
      this.falha.set(null);
      this.lista.set({ ...trecho, ...consulta });
      if (eraMais && !trecho.temMais) {
        this.focarPrimeiraNova(anterior.itens.length);
      }
      return;
    }
    this.falha.set(eraMais ? 'mais' : 'tela');
    if (eraMais) {
      this.mostrarFalha();
    }
    // Depois de gravar ou de trocar de mês, a lista antiga não vale mais.
    if (!eraMais) {
      this.lista.set(null);
    }
  }

  /** O aviso nasce acima do botão, no fim da lista, e pode cair fora da tela. */
  private mostrarFalha(): void {
    this.depoisDeDesenhar(() => {
      const mais = this.elemento.nativeElement.querySelector('.mais');
      // Só para quem continua no botão: quem rolou para outro ponto fica onde está.
      if (mais?.contains(document.activeElement)) {
        mais.scrollIntoView?.({ block: 'nearest' });
      }
    });
  }

  /** O "Carregar mais" sumiu com o foco nele. */
  private focarPrimeiraNova(indice: number): void {
    const botao = this.elemento.nativeElement.querySelector('.mais button');
    if (botao && botao === document.activeElement) {
      this.depoisDeDesenhar(() => this.focarAPartirDe(indice));
    }
  }

  private depoisDeDesenhar(acao: () => void): void {
    afterNextRender(acao, { injector: this.injetor });
  }

  /** `indice` conta todas as linhas; a de ajuste não recebe foco. Sem outra depois, a anterior. */
  private focarAPartirDe(indice: number): void {
    const todas = [...this.elemento.nativeElement.querySelectorAll('li[appLinhaDeLancamento]')];
    const antes = todas.slice(0, indice).filter((linha) => linha.querySelector('button')).length;
    this.focarLinha(antes);
  }

  /** `indice` é a posição entre as linhas que se podem tocar. */
  private focarLinha(indice = this.linha): void {
    const linhas = this.elemento.nativeElement.querySelectorAll<HTMLElement>(LINHAS);
    const linha = indice < 0 ? undefined : linhas[Math.min(indice, linhas.length - 1)];
    if (linha) {
      linha.focus();
    } else {
      this.focarTitulo();
    }
  }
}
