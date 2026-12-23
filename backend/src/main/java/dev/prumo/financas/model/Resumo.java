package dev.prumo.financas.model;

import java.math.BigDecimal;
import java.time.YearMonth;
import java.util.List;

/**
 * O resumo de um mês.
 *
 * @param primeiroMes o do lançamento mais antigo; {@code null} sem lançamentos
 * @param totais saldos do fim do mês e gasto dele
 * @param hoje só no mês atual; nos outros é {@code null}
 */
public record Resumo(
    YearMonth mesAtual,
    YearMonth primeiroMes,
    Totais totais,
    BigDecimal investidoNoMes,
    GastosDoDia hoje,
    List<GastoPorCategoria> categorias,
    List<Lancamento> ultimosLancamentos) {

  /**
   * Investimentos menos resgates do mês. Os tipos são citados um a um: um ajuste também muda o
   * saldo investido, mas não é dinheiro aplicado.
   */
  public static BigDecimal investidoNoMes(List<SomaPorTipo> somas) {
    BigDecimal investido = new BigDecimal("0.00");
    for (SomaPorTipo soma : somas) {
      if (soma.tipo() == TipoLancamento.INVESTIMENTO) {
        investido = investido.add(soma.noMes());
      } else if (soma.tipo() == TipoLancamento.RESGATE) {
        investido = investido.subtract(soma.noMes());
      }
    }
    return investido;
  }
}
