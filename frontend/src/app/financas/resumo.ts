/** Partes de `GET /api/financas/resumo` (contrato v1 da PRUMO-12) que as telas já usam. */
export interface Categoria {
  id: number;
  nome: string;
}

export interface Lancamento {
  id: number;
  tipo: 'GASTO' | 'RECEITA' | 'INVESTIMENTO' | 'RESGATE';
  valor: number;
  categoria: Categoria | null;
  descricao: string;
  data: string;
}

export interface Resumo {
  /** `AAAA-MM`. */
  mes: string;
  saldo: number;
  /** Só existe no mês atual. */
  hoje: {
    gasto: number;
    quantidade: number;
    gastos: Lancamento[];
  } | null;
}
