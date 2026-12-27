/**
 * `GET /api/financas/resumo` (contrato v1 da PRUMO-12) e o lançamento com ajuste e
 * `efeitoNoSaldo` (contrato v1 da PRUMO-15).
 */
export interface Categoria {
  id: number;
  nome: string;
}

export type TipoDeLancamento =
  'GASTO' | 'RECEITA' | 'INVESTIMENTO' | 'RESGATE' | 'AJUSTE_SALDO' | 'AJUSTE_INVESTIDO';

export interface Lancamento {
  id: number;
  tipo: TipoDeLancamento;
  /** Positivo, menos nos ajustes, em que é a diferença com sinal. */
  valor: number;
  categoria: Categoria | null;
  descricao: string;
  data: string;
  /** Quanto o lançamento soma ao saldo da conta, com sinal. */
  efeitoNoSaldo: number;
}

export interface GastoDaCategoria {
  categoria: Categoria;
  total: number;
  percentual: number;
  percentualDaMaior: number;
}

export interface Resumo {
  /** `AAAA-MM`. */
  mes: string;
  mesAtual: string;
  /** `null` quando não há nenhum lançamento. */
  primeiroMes: string | null;
  saldo: number;
  saldoInvestido: number;
  investidoNoMes: number;
  gastoDoMes: number;
  /** Só existe no mês atual. */
  hoje: {
    gasto: number;
    quantidade: number;
    gastos: Lancamento[];
  } | null;
  categorias: GastoDaCategoria[];
  ultimosLancamentos: Lancamento[];
}
