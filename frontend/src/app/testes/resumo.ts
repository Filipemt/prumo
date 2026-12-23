import type { Lancamento, Resumo, TipoDeLancamento } from '../financas/resumo';

export const URL_DO_RESUMO = '/api/financas/resumo';

export function gasto(id: number, valor: number, descricao: string, categoria = 'Mercado') {
  return {
    id,
    tipo: 'GASTO',
    valor,
    categoria: { id: 1, nome: categoria },
    descricao,
    data: '2026-12-20',
    efeitoNoSaldo: -valor,
  } satisfies Lancamento;
}

/** Os outros tipos não têm categoria. */
export function lancamento(
  id: number,
  tipo: Exclude<TipoDeLancamento, 'GASTO'>,
  valor: number,
  efeitoNoSaldo: number,
  descricao = '',
  data = '2026-12-15',
): Lancamento {
  return { id, tipo, valor, categoria: null, descricao, data, efeitoNoSaldo };
}

function daCategoria(
  id: number,
  nome: string,
  total: number,
  percentual: number,
  percentualDaMaior: number,
) {
  return { categoria: { id, nome }, total, percentual, percentualDaMaior };
}

/** Os valores são fictícios e não fecham entre si: a tela mostra o que recebe, sem somar. */
export const RESUMO = {
  mes: '2026-12',
  mesAtual: '2026-12',
  primeiroMes: '2026-10',
  saldo: 4280.5,
  saldoInvestido: 12500,
  investidoNoMes: 500,
  gastoDoMes: 3041.7,
  hoje: {
    gasto: 38.9,
    quantidade: 2,
    gastos: [gasto(41, 20, '', 'Transporte'), gasto(40, 18.9, 'Padaria')],
  },
  categorias: [
    daCategoria(3, 'Moradia', 1200, 39, 100),
    daCategoria(1, 'Mercado', 812.4, 27, 68),
    daCategoria(2, 'Transporte', 214.5, 7, 18),
  ],
  ultimosLancamentos: [
    gasto(41, 20, 'Corrida de exemplo', 'Transporte'),
    gasto(40, 18.9, 'Padaria'),
    lancamento(39, 'INVESTIMENTO', 500, -500, 'Aplicação de exemplo', '2026-12-19'),
    lancamento(38, 'RECEITA', 6200, 6200, 'Salário de exemplo', '2026-12-05'),
  ],
} satisfies Resumo;

export const SEM_GASTO_HOJE = {
  ...RESUMO,
  hoje: { gasto: 0, quantidade: 0, gastos: [] },
} satisfies Resumo;

export const MES_PASSADO = {
  ...RESUMO,
  mes: '2026-11',
  saldo: 3900,
  gastoDoMes: 1500,
  hoje: null,
} satisfies Resumo;

export const MES_SEM_LANCAMENTOS = {
  ...MES_PASSADO,
  investidoNoMes: 0,
  gastoDoMes: 0,
  categorias: [],
  ultimosLancamentos: [],
} satisfies Resumo;
