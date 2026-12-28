package dev.prumo.agenda.model;

import java.time.LocalDate;
import java.time.ZonedDateTime;

public sealed interface Horario {

  /** O começo na linha do tempo do Prumo, para ordenar; o dia inteiro começa à meia-noite. */
  ZonedDateTime comeco();

  /** {@code ultimo} é o último dia ocupado, inclusive. */
  record DiaInteiro(LocalDate primeiro, LocalDate ultimo, ZonedDateTime comeco)
      implements Horario {}

  record ComHora(ZonedDateTime comeco, ZonedDateTime fim) implements Horario {}
}
