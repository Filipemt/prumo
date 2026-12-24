import { HttpErrorResponse } from '@angular/common/http';
import {
  Component,
  Injector,
  afterNextRender,
  computed,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { catchError, map, of, switchMap, tap } from 'rxjs';
import { BarraDeCategoria } from '../componentes/barra-de-categoria';
import { Botao } from '../componentes/botao';
import { CabecalhoDeTela } from '../componentes/cabecalho-de-tela';
import { CabecalhoDoPainel } from '../componentes/cabecalho-do-painel';
import { EstadoDeErro } from '../componentes/estado-de-erro';
import { EstadoVazio } from '../componentes/estado-vazio';
import { LinhaDeLancamento } from '../componentes/linha-de-lancamento';
import { Painel } from '../componentes/painel';
import { TrocaDeMes } from '../componentes/troca-de-mes';
import { VazioCompacto } from '../componentes/vazio-compacto';
import { ehMes, mesVizinho, nomeDoMes, tituloDoMes } from '../formato/datas';
import { emReais } from '../formato/dinheiro';
import { AcaoDeAdicionar } from '../estrutura/acao-de-adicionar';
import { TELA_LARGA } from '../tela/tela-larga';
import { CarregandoFinancas } from './carregando-financas';
import { EnviosFalhos } from './envios-falhos';
import { FormularioDoLancamento } from './formulario-do-lancamento';
import { naTela } from './lancamento-na-tela';
import { LancamentosApi } from './lancamentos-api';
import { Lancamento, Resumo } from './resumo';
import { ResumoApi } from './resumo-api';
import { ResumoDoMes } from './resumo-do-mes';

interface Pedido {
  mes: string | undefined;
  tentativa: number;
}

/** A situação do mês num relance. O mês escolhido fica no endereço (`?mes=AAAA-MM`). */
@Component({
  selector: 'app-financas',
  imports: [
    BarraDeCategoria,
    Botao,
    CabecalhoDeTela,
    CabecalhoDoPainel,
    CarregandoFinancas,
    EnviosFalhos,
    EstadoDeErro,
    EstadoVazio,
    FormularioDoLancamento,
    LinhaDeLancamento,
    Painel,
    ResumoDoMes,
    TrocaDeMes,
    VazioCompacto,
  ],
  templateUrl: './financas.html',
  styleUrls: ['./financas.css', './paineis.css'],
})
export class Financas {
  private readonly api = inject(ResumoApi);
  private readonly lancamentosApi = inject(LancamentosApi);
  private readonly injetor = inject(Injector);
  private readonly router = inject(Router);
  private readonly rota = inject(ActivatedRoute);
  protected readonly larga = inject(TELA_LARGA);
  protected readonly emReais = emReais;
  private readonly cabecalho = viewChild.required(CabecalhoDeTela);

  /** Parâmetro do endereço; o que não é um mês vale como ausente. */
  readonly mes = input<string>();
  private readonly mesPedido = computed(() => {
    const mes = this.mes();
    return ehMes(mes) ? mes : undefined;
  });
  private readonly tentativa = signal(0);
  private readonly pedido = computed<Pedido>(() => ({
    mes: this.mesPedido(),
    tentativa: this.tentativa(),
  }));
  /** Até onde dá para navegar, pela última resposta. */
  private readonly limites = signal<Pick<Resumo, 'mesAtual' | 'primeiroMes'> | null>(null);

  /**
   * Depois de gravar, o mesmo pedido é feito de novo. Como é o mesmo, a tela atual fica até a
   * resposta chegar e é trocada inteira, de uma vez.
   */
  private readonly consulta = computed(() => ({
    pedido: this.pedido(),
    versao: this.lancamentosApi.versao(),
  }));

  /** Um pedido novo cancela o anterior. */
  private readonly resposta = toSignal(
    toObservable(this.consulta).pipe(
      switchMap(({ pedido }) =>
        this.api.doMes(pedido.mes).pipe(
          tap((resumo) => {
            this.limites.set(resumo);
            this.reporFocoPerdido();
          }),
          map((resumo) => ({ pedido, resumo })),
          catchError((erro: HttpErrorResponse) => {
            // A lista sai da tela, e o foco que estava nela se perderia.
            this.reporFocoPerdido();
            // Mês que o backend recusa (futuro, por exemplo): não adianta tentar de novo.
            if (erro.status === 400 && pedido.mes) {
              this.irPara(undefined, true);
            }
            return of({ pedido, resumo: null });
          }),
        ),
      ),
    ),
  );

  /** Resposta de outro pedido não vale: a tela volta a carregando no mesmo instante. */
  private readonly atual = computed(() => {
    const resposta = this.resposta();
    return resposta?.pedido === this.pedido() ? resposta : null;
  });

  protected readonly estado = computed(() => {
    const atual = this.atual();
    return atual ? (atual.resumo ? 'conteudo' : 'erro') : 'carregando';
  });
  protected readonly resumo = computed(() => this.atual()?.resumo ?? null);

  private readonly mesExibido = computed(
    () => this.mesPedido() ?? this.resumo()?.mes ?? this.limites()?.mesAtual,
  );
  protected readonly titulo = computed(() => {
    const mes = this.mesExibido();
    return mes ? tituloDoMes(mes) : 'Finanças';
  });
  protected readonly nomeDoMes = computed(() => {
    const resumo = this.resumo();
    return resumo ? nomeDoMes(resumo.mes) : '';
  });
  protected readonly anuncio = computed(() => {
    switch (this.estado()) {
      case 'carregando':
        return `Carregando ${this.titulo()}`;
      case 'conteudo':
        return `${this.titulo()} carregado`;
      default:
        return '';
    }
  });
  protected readonly lancamentos = computed(
    () => this.resumo()?.ultimosLancamentos.map(naTela) ?? [],
  );

  protected readonly podeVoltar = computed(() => {
    const mes = this.mesExibido();
    const primeiro = this.limites()?.primeiroMes;
    return !!mes && !!primeiro && mes > primeiro;
  });
  protected readonly podeAvancar = computed(() => {
    const mes = this.mesExibido();
    const limite = this.limites()?.mesAtual;
    return !!mes && !!limite && mes < limite;
  });

  /** O formulário aberto e o botão que o abriu. */
  protected readonly formulario = signal<{
    lancamento: Lancamento | null;
    origem: HTMLElement;
  } | null>(null);
  private devolverFoco = false;
  /** O que acabou de ser gravado, à espera de a folha sair para ser anunciado. */
  protected gravacao = '';
  /** Vale para o mês em que se gravou; trocar de mês volta ao anúncio da tela. */
  private readonly anunciado = signal<{ texto: string; pedido: Pedido } | null>(null);
  protected readonly confirmacao = computed(() => {
    const anunciado = this.anunciado();
    return anunciado?.pedido === this.pedido() ? anunciado.texto : '';
  });

  constructor() {
    inject(AcaoDeAdicionar).usar((origem) => this.abrirFormulario(null, origem));
  }

  protected abrirFormulario(lancamento: Lancamento | null, origem: HTMLElement): void {
    this.gravacao = '';
    this.anunciado.set(null);
    this.formulario.set({ lancamento, origem });
  }

  protected fecharFormulario(): void {
    const origem = this.formulario()?.origem;
    if (!origem) {
      return;
    }
    this.formulario.set(null);
    this.devolverFoco = true;
    // Só depois de a folha sair: enquanto ela está aberta, o resto da página não aceita foco.
    afterNextRender(
      () => {
        this.anunciado.set({ texto: this.gravacao, pedido: this.pedido() });
        if (origem.isConnected) {
          origem.focus();
        } else {
          this.cabecalho().focarTitulo();
        }
      },
      { injector: this.injetor },
    );
  }

  /** A linha que abriu o formulário pode sumir com os valores novos; o foco vai ao título. */
  private reporFocoPerdido(): void {
    if (!this.devolverFoco) {
      return;
    }
    this.devolverFoco = false;
    afterNextRender(
      () => {
        if (document.activeElement === document.body) {
          this.cabecalho().focarTitulo();
        }
      },
      { injector: this.injetor },
    );
  }

  protected focarTitulo(): void {
    this.cabecalho().focarTitulo();
  }

  protected mudar(passos: -1 | 1): void {
    // O botão só é redesenhado depois; uma segunda ativação seguida chegaria aqui no limite.
    if (!(passos < 0 ? this.podeVoltar() : this.podeAvancar())) {
      return;
    }
    const novo = mesVizinho(this.mesExibido()!, passos);
    // O mês atual fica fora do endereço: quem diz qual é ele é o backend.
    this.irPara(novo === this.limites()?.mesAtual ? undefined : novo);
  }

  protected tentarDeNovo(): void {
    // O botão some ao recarregar; sem isto o foco cairia no início da página.
    this.cabecalho().focarTitulo();
    this.tentativa.update((tentativa) => tentativa + 1);
  }

  private irPara(mes: string | undefined, replaceUrl = false): void {
    void this.router.navigate([], {
      relativeTo: this.rota,
      queryParams: { mes: mes ?? null },
      replaceUrl,
    });
  }
}
