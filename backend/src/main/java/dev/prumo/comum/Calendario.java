package dev.prumo.comum;

import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneId;

/** O dia do Prumo vira em São Paulo, em qualquer área. */
public final class Calendario {

  private static final ZoneId FUSO = ZoneId.of("America/Sao_Paulo");

  private Calendario() {}

  public static LocalDate hoje(Clock clock) {
    return LocalDate.now(clock.withZone(FUSO));
  }
}
