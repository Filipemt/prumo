package dev.prumo.comum;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.ZoneOffset;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class CalendarioTest {

  @ParameterizedTest
  @CsvSource({
    // São Paulo (UTC-3) já virou o dia 30; Nova York (UTC-5) ainda está no 29: o caso da usuária.
    "2026-12-30T03:30:00Z, America/Sao_Paulo, 2026-12-30",
    "2026-12-30T03:30:00Z, America/New_York, 2026-12-29",
    // Fuso à frente de São Paulo: Tóquio (UTC+9) já está no 30, São Paulo ainda no 29.
    "2026-12-29T20:00:00Z, America/Sao_Paulo, 2026-12-29",
    "2026-12-29T20:00:00Z, Asia/Tokyo, 2026-12-30",
    // A meia-noite de cada fuso, e o segundo antes dela.
    "2026-12-30T04:59:59Z, America/New_York, 2026-12-29",
    "2026-12-30T05:00:00Z, America/New_York, 2026-12-30",
    // O ano vira em cada fuso na sua hora.
    "2027-01-01T02:59:59Z, America/Sao_Paulo, 2026-12-31",
    "2027-01-01T03:00:00Z, America/Sao_Paulo, 2027-01-01"
  })
  @DisplayName("o dia é o do fuso informado, e não o de São Paulo nem o do relógio")
  void hojeNoFuso(String instante, String fuso, String esperado) {
    Clock relogio = Clock.fixed(Instant.parse(instante), ZoneOffset.UTC);

    assertThat(Calendario.hoje(relogio, ZoneId.of(fuso))).isEqualTo(LocalDate.parse(esperado));
  }
}
