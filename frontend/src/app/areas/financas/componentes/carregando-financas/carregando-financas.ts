import { Component, inject } from '@angular/core';
import { CabecalhoDoPainel } from '@componentes/cabecalho-do-painel/cabecalho-do-painel';
import { Esqueleto } from '@componentes/esqueleto/esqueleto';
import { Painel } from '@componentes/painel/painel';
import { TELA_LARGA } from '@nucleo/tela-larga/tela-larga';

/** O board "Finanças · Carregando": os painéis com os títulos e esqueletos no lugar dos dados. */
@Component({
  selector: 'app-carregando-financas',
  imports: [CabecalhoDoPainel, Esqueleto, Painel],
  templateUrl: './carregando-financas.html',
  styleUrls: [
    '../resumo-do-mes/resumo-do-mes.css',
    '../../telas/financas/paineis.css',
    './carregando-financas.css',
  ],
})
export class CarregandoFinancas {
  protected readonly larga = inject(TELA_LARGA);
  protected readonly resumos = [
    { id: 'saldo', icone: 'carteira', titulo: 'Saldo' },
    { id: 'investido', icone: 'investimento', titulo: 'Saldo investido' },
    { id: 'gasto', icone: 'gasto', titulo: 'Gasto do mês' },
  ] as const;
  /** Larguras do design, em % da barra. */
  protected readonly barras = [100, 75, 53, 34];
  protected readonly linhas = [150, 120, 170, 130];
}
