import { Component, effect, inject, input, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { Subject, catchError, of, switchMap } from 'rxjs';
import { CabecalhoDoPainel } from '@componentes/cabecalho-do-painel/cabecalho-do-painel';
import { Esqueleto } from '@componentes/esqueleto/esqueleto';
import { LinhaDeDetalhe } from '@componentes/linha-de-detalhe/linha-de-detalhe';
import { Link } from '@componentes/link/link';
import { ValorEmDinheiro } from '@componentes/valor-em-dinheiro/valor-em-dinheiro';
import { VazioCompacto } from '@componentes/vazio-compacto/vazio-compacto';
import { AREAS } from '@estrutura/areas';
import { nomeDoMes } from '@nucleo/formato/datas';
import { comoGasto, emReais } from '@nucleo/formato/dinheiro';
import { LancamentosApi } from '@areas/financas/dados/lancamentos-api';
import { Resumo } from '@areas/financas/dados/resumo';
import { ResumoApi } from '@areas/financas/dados/resumo-api';
import { ConteudoDoPainel } from '../conteudo-do-painel/conteudo-do-painel';
import { PainelNaTela } from '../../dados/paineis';

/** O painel "Dinheiro" de Hoje: saldo e gastos do dia, como o resumo os traz. */
@Component({
  selector: 'app-painel-dinheiro',
  imports: [
    CabecalhoDoPainel,
    ConteudoDoPainel,
    Esqueleto,
    LinhaDeDetalhe,
    Link,
    RouterLink,
    ValorEmDinheiro,
    VazioCompacto,
  ],
  templateUrl: './painel-dinheiro.html',
  styleUrl: './painel-dinheiro.css',
})
export class PainelDinheiro {
  readonly painel = input.required<PainelNaTela>();

  private readonly api = inject(ResumoApi);
  private readonly pedidos = new Subject<void>();
  /** Só tem valor depois de uma resposta com sucesso. */
  protected readonly resumo = signal<Resumo | null>(null);

  protected readonly financas = `/${AREAS.financas.caminho}`;
  protected readonly emReais = emReais;
  protected readonly comoGasto = comoGasto;
  protected readonly nomeDoMes = nomeDoMes;

  constructor() {
    this.pedidos
      .pipe(
        // Um pedido novo cancela o anterior, que traria o estado de antes da gravação.
        switchMap(() => this.api.doMes().pipe(catchError(() => of(null)))),
        takeUntilDestroyed(),
      )
      .subscribe((resumo) => {
        this.resumo.set(resumo);
        this.painel().estado.set(resumo ? 'conteudo' : { tentarDeNovo: () => this.tentarDeNovo() });
      });
    // Na abertura e a cada lançamento gravado.
    const lancamentos = inject(LancamentosApi);
    effect(() => {
      lancamentos.versao();
      untracked(() => this.consultar());
    });
  }

  /** Numa releitura, o que está na tela fica até a resposta chegar. */
  private consultar(): void {
    if (!this.resumo()) {
      this.painel().estado.set('carregando');
    }
    this.pedidos.next();
  }

  private tentarDeNovo(): void {
    // Dois toques seguidos fazem uma consulta só.
    if (this.painel().estado() !== 'carregando') {
      this.consultar();
    }
  }
}
