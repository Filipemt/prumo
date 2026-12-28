package dev.prumo.treino.model;

import java.math.BigDecimal;

/**
 * @param posicao identifica o exercício dentro do treino
 * @param planejado como estava na ficha quando o treino começou
 * @param carga em kg, ou {@code null}
 * @param ultimaCarga a de antes deste treino, ou {@code null}
 */
public record ExercicioDaSessao(
    int posicao,
    ExercicioDaFicha planejado,
    boolean feito,
    BigDecimal carga,
    BigDecimal ultimaCarga) {

  public ExercicioDaSessao comUltimaCarga(BigDecimal ultima) {
    return new ExercicioDaSessao(posicao, planejado, feito, carga, ultima);
  }
}
