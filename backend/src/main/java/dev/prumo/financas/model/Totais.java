package dev.prumo.financas.model;

import java.math.BigDecimal;
import java.time.YearMonth;
import java.util.List;

/** Saldos calculados a partir dos lançamentos, e o gasto de um mês. */
public record Totais(
    BigDecimal saldo, BigDecimal saldoInvestido, YearMonth mes, BigDecimal gastoDoMes) {

  private static final BigDecimal ZERO = new BigDecimal("0.00");

  public static Totais de(YearMonth mes, List<SomaPorTipo> somas) {
    BigDecimal saldo = ZERO;
    BigDecimal investido = ZERO;
    BigDecimal gasto = ZERO;
    for (SomaPorTipo soma : somas) {
      saldo = saldo.add(soma.total().multiply(BigDecimal.valueOf(soma.tipo().sinalNoSaldo())));
      investido =
          investido.add(soma.total().multiply(BigDecimal.valueOf(soma.tipo().sinalNoInvestido())));
      if (soma.tipo() == TipoLancamento.GASTO) {
        gasto = gasto.add(soma.noMes());
      }
    }
    return new Totais(saldo, investido, mes, gasto);
  }
}
