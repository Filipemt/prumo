package dev.prumo.treino.dto;

import dev.prumo.treino.model.ExercicioDaFicha;
import dev.prumo.treino.model.Ficha;
import java.util.List;

public record FichaResponse(long id, String nome, String descricao, List<Item> exercicios) {

  public record Item(
      long exercicioId,
      String nome,
      int series,
      int repeticoes,
      int descansoSegundos,
      boolean pesoDoCorpo) {

    static Item de(ExercicioDaFicha e) {
      return new Item(
          e.exercicioId(),
          e.nome(),
          e.series(),
          e.repeticoes(),
          e.descansoSegundos(),
          e.pesoDoCorpo());
    }
  }

  public static FichaResponse de(Ficha ficha) {
    return new FichaResponse(
        ficha.id(),
        ficha.nome(),
        ficha.descricao(),
        ficha.exercicios().stream().map(Item::de).toList());
  }
}
