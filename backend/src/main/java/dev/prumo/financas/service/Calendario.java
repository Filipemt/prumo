package dev.prumo.financas.service;

import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneId;

/** O calendário das finanças: o dia vira em São Paulo, e nada é anterior a 1900. */
final class Calendario {

  static final LocalDate DATA_MINIMA = LocalDate.of(1900, 1, 1);
  private static final ZoneId FUSO = ZoneId.of("America/Sao_Paulo");

  private Calendario() {}

  static LocalDate hoje(Clock clock) {
    return LocalDate.now(clock.withZone(FUSO));
  }
}
