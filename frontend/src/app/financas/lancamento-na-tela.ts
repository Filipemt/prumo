import { TipoDaLinha } from '../componentes/linha-de-lancamento';
import { diaEMes } from '../formato/datas';
import { comSinal } from '../formato/dinheiro';
import { ehEditavel } from './rascunho';
import { Lancamento, TipoDeLancamento } from './resumo';

/** A variante da linha, o nome do tipo e o texto da etiqueta. */
const POR_TIPO: Record<TipoDeLancamento, [TipoDaLinha, string, string]> = {
  GASTO: ['gasto', 'Gasto', ''],
  RECEITA: ['receita', 'Receita', 'Receita'],
  INVESTIMENTO: ['investimento', 'Investimento', 'Investimento'],
  // O design não desenha o resgate: segue o investimento, com o próprio nome.
  RESGATE: ['investimento', 'Resgate', 'Resgate'],
  AJUSTE_SALDO: ['ajuste', 'Ajuste de saldo', 'Ajuste'],
  AJUSTE_INVESTIDO: ['ajuste', 'Ajuste do saldo investido', 'Ajuste'],
};

export function nomeDoTipo(tipo: TipoDeLancamento): string {
  return POR_TIPO[tipo][1];
}

/** Com `semData`, para listas em que o dia já está no título do grupo. */
export function naTela(lancamento: Lancamento, { semData = false } = {}) {
  const { tipo, valor, categoria, descricao, data, efeitoNoSaldo } = lancamento;
  const [variante, nome, etiqueta] = POR_TIPO[tipo];
  const titulo = descricao || categoria?.nome || nome;
  // A categoria não se repete quando já é o título.
  const detalhes = [
    categoria?.nome === titulo ? '' : categoria?.nome,
    semData ? '' : diaEMes(data),
  ];
  return {
    id: lancamento.id,
    lancamento,
    editavel: ehEditavel(lancamento),
    tipo: variante,
    descricao: titulo,
    etiqueta,
    detalhes: detalhes.filter(Boolean).join(' · '),
    // A perda ou o rendimento do investido não mexe no saldo: o sinal é o do próprio valor.
    valor: comSinal(valor, tipo === 'AJUSTE_INVESTIDO' ? valor : efeitoNoSaldo),
  };
}
