import { Component, DestroyRef, OnInit, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { CabecalhoDoPainel } from '@componentes/cabecalho-do-painel/cabecalho-do-painel';
import { Esqueleto } from '@componentes/esqueleto/esqueleto';
import { LinhaDeDetalhe } from '@componentes/linha-de-detalhe/linha-de-detalhe';
import { Link } from '@componentes/link/link';
import { ValorEmDinheiro } from '@componentes/valor-em-dinheiro/valor-em-dinheiro';
import { VazioCompacto } from '@componentes/vazio-compacto/vazio-compacto';
import { AREAS } from '../../../../estrutura/areas';
import { nomeDoMes } from '@nucleo/formato/datas';
import { comoGasto, emReais } from '@nucleo/formato/dinheiro';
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
export class PainelDinheiro implements OnInit {
  readonly painel = input.required<PainelNaTela>();

  private readonly api = inject(ResumoApi);
  private readonly destruido = inject(DestroyRef);
  /** Só tem valor depois de uma resposta com sucesso. */
  protected readonly resumo = signal<Resumo | null>(null);

  protected readonly financas = `/${AREAS.financas.caminho}`;
  protected readonly emReais = emReais;
  protected readonly comoGasto = comoGasto;
  protected readonly nomeDoMes = nomeDoMes;

  ngOnInit(): void {
    this.carregar();
  }

  private carregar(): void {
    const estado = this.painel().estado;
    // Dois toques seguidos em "Tentar de novo" fazem uma consulta só.
    if (estado() === 'carregando') {
      return;
    }
    estado.set('carregando');
    this.api
      .doMes()
      .pipe(takeUntilDestroyed(this.destruido))
      .subscribe({
        next: (resumo) => {
          this.resumo.set(resumo);
          estado.set('conteudo');
        },
        error: () => estado.set({ tentarDeNovo: () => this.carregar() }),
      });
  }
}
