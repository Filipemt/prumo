package dev.prumo.financas.dto;

import dev.prumo.financas.model.Totais;
import java.math.BigDecimal;
import java.time.YearMonth;

public record TotaisResponse(
    BigDecimal saldo, BigDecimal saldoInvestido, YearMonth mes, BigDecimal gastoDoMes) {

  public static TotaisResponse de(Totais totais) {
    return new TotaisResponse(
        totais.saldo(), totais.saldoInvestido(), totais.mes(), totais.gastoDoMes());
  }
}
