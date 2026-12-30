package dev.prumo.financas.service;

import dev.prumo.comum.CamposInvalidosException;
import java.time.Clock;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.ZoneId;
import java.util.Map;

/** O calendário das finanças: nada é anterior a 1900. */
final class Calendario {

  static final LocalDate DATA_MINIMA = LocalDate.of(1900, 1, 1);

  private Calendario() {}

  /** Recusa o mês anterior à data mínima. */
  static void conferirMinimo(YearMonth mes) {
    if (mes.getYear() < DATA_MINIMA.getYear()) {
      throw new CamposInvalidosException(Map.of("mes", "Valor inválido."));
    }
  }

  static LocalDate hoje(Clock clock, ZoneId fuso) {
    return dev.prumo.comum.Calendario.hoje(clock, fuso);
  }
}
