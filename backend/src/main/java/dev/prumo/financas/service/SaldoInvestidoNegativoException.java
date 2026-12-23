package dev.prumo.financas.service;

import java.time.LocalDate;

public class SaldoInvestidoNegativoException extends RuntimeException {

  private final transient LocalDate dia;

  SaldoInvestidoNegativoException(LocalDate dia) {
    this.dia = dia;
  }

  /** O primeiro dia que terminaria com o saldo investido negativo. */
  public LocalDate dia() {
    return dia;
  }
}
