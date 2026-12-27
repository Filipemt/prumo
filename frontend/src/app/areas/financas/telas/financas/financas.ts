import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, input, linkedSignal, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, map, of, switchMap, tap } from 'rxjs';
import { BarraDeCategoria } from '@componentes/barra-de-categoria/barra-de-categoria';
import { Botao } from '@componentes/botao/botao';
import { CabecalhoDeTela } from '@componentes/cabecalho-de-tela/cabecalho-de-tela';
import { CabecalhoDoPainel } from '@componentes/cabecalho-do-painel/cabecalho-do-painel';
import { EstadoDeErro } from '@componentes/estado-de-erro/estado-de-erro';
import { EstadoVazio } from '@componentes/estado-vazio/estado-vazio';
import { LinhaDeLancamento } from '@componentes/linha-de-lancamento/linha-de-lancamento';
import { Link } from '@componentes/link/link';
import { Painel } from '@componentes/painel/painel';
import { TrocaDeMes } from '@componentes/troca-de-mes/troca-de-mes';
import { VazioCompacto } from '@componentes/vazio-compacto/vazio-compacto';
import { ehMes, mesVizinho, nomeDoMes, tituloDoMes } from '@nucleo/formato/datas';
import { emReais } from '@nucleo/formato/dinheiro';
import { AcaoDeAdicionar } from '../../../../estrutura/acao-de-adicionar';
import { TELA_LARGA } from '@nucleo/tela-larga/tela-larga';
import { CarregandoFinancas } from '../../componentes/carregando-financas/carregando-financas';
import { EnviosFalhos } from '../../componentes/envios-falhos/envios-falhos';
import { fixarMesAoAbrirALista } from './fixar-mes';
import { FolhaDoAjuste } from '../../componentes/folha-do-ajuste/folha-do-ajuste';
import { FolhaDoLancamento } from '../../componentes/formulario-do-lancamento/folha-do-lancamento';
import { FormularioDoLancamento } from '../../componentes/formulario-do-lancamento/formulario-do-lancamento';
import { naTela } from '../../dados/lancamento-na-tela';
import { LancamentosApi, TipoDeAjuste } from '../../dados/lancamentos-api';
import { Resumo } from '../../dados/resumo';
import { ResumoApi } from '../../dados/resumo-api';
import { ResumoDoMes } from '../../componentes/resumo-do-mes/resumo-do-mes';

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
    FolhaDoAjuste,
    FormularioDoLancamento,
    LinhaDeLancamento,
    Link,
    Painel,
    ResumoDoMes,
    RouterLink,
    TrocaDeMes,
    VazioCompacto,
  ],
  templateUrl: './financas.html',
  styleUrls: ['./financas.css', './paineis.css'],
})
export class Financas {
  private readonly api = inject(ResumoApi);
  private readonly lancamentosApi = inject(LancamentosApi);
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
            this.folha.reporFocoPerdido();
          }),
          map((resumo) => ({ pedido, resumo })),
          catchError((erro: HttpErrorResponse) => {
            // A lista sai da tela, e o foco que estava nela se perderia.
            this.folha.reporFocoPerdido();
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
  /** A folha do ajuste continua com o valor atual se uma nova consulta falhar por baixo dela. */
  private readonly ultimoResumo = linkedSignal<Resumo | null, Resumo | null>({
    source: this.resumo,
    computation: (resumo, anterior) => resumo ?? anterior?.value ?? null,
  });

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
    () => this.resumo()?.ultimosLancamentos.map((item) => naTela(item)) ?? [],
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

  /** O formulário desta tela. Sem a linha que o abriu, o foco vai ao título. */
  protected readonly folha = new FolhaDoLancamento(this.pedido, () => this.focarTitulo());

  /** A lista recebe o mês que está na tela: quem diz qual é o atual é a API, não o aparelho. */
  protected readonly mesDaLista = computed(() => ({ mes: this.resumo()?.mes }));

  constructor() {
    inject(AcaoDeAdicionar).usar((origem) => this.folha.abrir(null, origem));
    fixarMesAoAbrirALista(() => this.resumo()?.mes);
    // O valor atual é o de hoje: a resposta de outro mês não pode tomar o lugar dele (CA5).
    toObservable(this.mesPedido)
      .pipe(takeUntilDestroyed())
      .subscribe(() => this.folha.fecharAjuste());
  }

  protected valorAtual(ajuste: TipoDeAjuste): number {
    const resumo = this.ultimoResumo()!;
    return ajuste === 'AJUSTE_SALDO' ? resumo.saldo : resumo.saldoInvestido;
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
