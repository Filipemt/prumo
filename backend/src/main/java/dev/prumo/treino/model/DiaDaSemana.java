package dev.prumo.treino.model;

/** Na ordem da ISO 8601: o número de {@code SEGUNDA} é 1. */
public enum DiaDaSemana {
  SEGUNDA,
  TERCA,
  QUARTA,
  QUINTA,
  SEXTA,
  SABADO,
  DOMINGO;

  public int numero() {
    return ordinal() + 1;
  }
}
