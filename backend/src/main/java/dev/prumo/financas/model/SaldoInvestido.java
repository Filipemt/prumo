package dev.prumo.financas.model;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

/** O saldo investido acumulado, olhado no fim de cada dia. */
public final class SaldoInvestido {

  private SaldoInvestido() {}

  /**
   * Primeiro dia que termina negativo. Os movimentos do mesmo dia valem juntos, sem depender da
   * ordem em que foram criados.
   *
   * @param somas em ordem de data
   */
  public static Optional<LocalDate> primeiroDiaNegativo(List<SomaDoDia> somas) {
    BigDecimal acumulado = BigDecimal.ZERO;
    for (int i = 0; i < somas.size(); i++) {
      SomaDoDia soma = somas.get(i);
      acumulado =
          acumulado.add(soma.total().multiply(BigDecimal.valueOf(soma.tipo().sinalNoInvestido())));
      boolean fimDoDia = i + 1 == somas.size() || !somas.get(i + 1).data().equals(soma.data());
      if (fimDoDia && acumulado.signum() < 0) {
        return Optional.of(soma.data());
      }
    }
    return Optional.empty();
  }
}
