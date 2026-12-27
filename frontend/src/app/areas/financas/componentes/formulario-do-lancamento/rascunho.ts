import { lerValor, paraCampo } from '@nucleo/formato/dinheiro';
import { PedidoDeLancamento, TipoEditavel } from '../../dados/lancamentos-api';
import { Lancamento } from '../../dados/resumo';

/** O que está nos campos, ainda como texto. */
export interface Rascunho {
  tipo: TipoEditavel;
  valor: string;
  categoriaId: string;
  descricao: string;
  data: string;
}

export type ErrosDoRascunho = Partial<Record<keyof Rascunho, string>>;

export const CAMPOS: (keyof Rascunho)[] = ['tipo', 'valor', 'categoriaId', 'descricao', 'data'];

export const TIPOS: { valor: TipoEditavel; rotulo: string }[] = [
  { valor: 'GASTO', rotulo: 'Gasto' },
  { valor: 'RECEITA', rotulo: 'Receita' },
  { valor: 'INVESTIMENTO', rotulo: 'Investimento' },
  { valor: 'RESGATE', rotulo: 'Resgate' },
];

export function ehEditavel(
  lancamento: Lancamento,
): lancamento is Lancamento & { tipo: TipoEditavel } {
  return TIPOS.some(({ valor }) => valor === lancamento.tipo);
}

/** Sem lançamento, o formulário abre em Gasto, com a data de hoje. */
export function rascunhoDe(lancamento: Lancamento | null, hoje: string): Rascunho {
  if (!lancamento || !ehEditavel(lancamento)) {
    return { tipo: 'GASTO', valor: '', categoriaId: '', descricao: '', data: hoje };
  }
  const { tipo, valor, categoria, descricao, data } = lancamento;
  return {
    tipo,
    valor: paraCampo(valor),
    categoriaId: categoria ? String(categoria.id) : '',
    descricao,
    data,
  };
}

/** As regras que dá para conferir antes de enviar; a API confere de novo. */
export function conferir(
  rascunho: Rascunho,
  hoje: string,
): { pedido: PedidoDeLancamento } | { erros: ErrosDoRascunho } {
  const { tipo, categoriaId, data } = rascunho;
  const lido = lerValor(rascunho.valor);
  const erros: ErrosDoRascunho = {};
  if ('erro' in lido) {
    erros.valor = lido.erro;
  }
  if (tipo === 'GASTO' && !categoriaId) {
    erros.categoriaId = 'Escolha a categoria do gasto.';
  }
  if (!data) {
    erros.data = 'Informe a data.';
  } else if (data > hoje) {
    erros.data = 'A data não pode ser futura.';
  } else if (data < '1900-01-01') {
    erros.data = 'Informe uma data a partir de 1900-01-01.';
  }
  // Sem `maxlength` no campo, que cortaria o texto colado sem avisar.
  const descricao = rascunho.descricao.trim();
  if (descricao.length > 200) {
    erros.descricao = 'Use até 200 caracteres.';
  }
  if (Object.keys(erros).length > 0 || 'erro' in lido) {
    return { erros };
  }
  const categoria = tipo === 'GASTO' ? { categoriaId: Number(categoriaId) } : {};
  return { pedido: { tipo, valor: lido.valor, ...categoria, descricao, data } };
}
