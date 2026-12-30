package dev.prumo.comum;

import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneId;

/**
 * O dia do Prumo vira no fuso de quem acessa (ver {@link FusoDoPedido}). São Paulo é o fuso de
 * quando o aparelho não diz o dele e o único da Agenda.
 */
public final class Calendario {

  public static final ZoneId FUSO = ZoneId.of("America/Sao_Paulo");

  private Calendario() {}

  public static LocalDate hoje(Clock clock, ZoneId fuso) {
    return LocalDate.now(clock.withZone(fuso));
  }
}
