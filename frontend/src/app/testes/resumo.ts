import type { Lancamento, Resumo } from '../financas/resumo';

export const URL_DO_RESUMO = '/api/financas/resumo';

export function gasto(id: number, valor: number, descricao: string, categoria = 'Mercado') {
  return {
    id,
    tipo: 'GASTO',
    valor,
    categoria: { id: 1, nome: categoria },
    descricao,
    data: '2026-12-20',
  } satisfies Lancamento;
}

/** Os valores são fictícios e não fecham entre si: a tela mostra o que recebe, sem somar. */
export const RESUMO = {
  mes: '2026-12',
  saldo: 4280.5,
  hoje: {
    gasto: 38.9,
    quantidade: 2,
    gastos: [gasto(41, 20, '', 'Transporte'), gasto(40, 18.9, 'Padaria')],
  },
} satisfies Resumo;

export const SEM_GASTO_HOJE = {
  ...RESUMO,
  hoje: { gasto: 0, quantidade: 0, gastos: [] },
} satisfies Resumo;
