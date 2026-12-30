package dev.prumo.treino.service;

import dev.prumo.comum.Calendario;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;

/** A hora e o dia saem da mesma leitura do relógio, para não caírem em lados da virada. */
record Momento(Instant agora, LocalDate hoje) {

  static Momento de(Clock clock, ZoneId fuso) {
    // Em microssegundos, que é o que o banco guarda.
    Instant agora = clock.instant().truncatedTo(ChronoUnit.MICROS);
    return new Momento(agora, Calendario.hoje(Clock.fixed(agora, ZoneOffset.UTC), fuso));
  }
}
