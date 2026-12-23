package dev.prumo.financas.model;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;

/** O gasto de uma categoria, com as partes já em percentual inteiro (meio para cima). */
public record GastoPorCategoria(
    Categoria categoria, BigDecimal total, int percentual, int percentualDaMaior) {

  /**
   * @param somas do maior para o menor total
   * @param gastoDoMes o total das somas
   */
  public static List<GastoPorCategoria> de(List<SomaPorCategoria> somas, BigDecimal gastoDoMes) {
    return somas.stream()
        .map(soma ->
            new GastoPorCategoria(
                soma.categoria(),
                soma.total(),
                percentual(soma.total(), gastoDoMes),
                percentual(soma.total(), somas.getFirst().total())))
        .toList();
  }

  private static int percentual(BigDecimal parte, BigDecimal todo) {
    return parte.movePointRight(2).divide(todo, 0, RoundingMode.HALF_UP).intValueExact();
  }
}
