package dev.prumo.treino.dto;

import dev.prumo.treino.model.ExercicioDaFicha;
import dev.prumo.treino.model.Ficha;
import dev.prumo.treino.model.TreinoDoDia;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

/** {@code ficha} nula é descanso. */
public record TreinoDoDiaResponse(LocalDate dia, FichaDeHoje ficha, List<SessaoResponse> treinos) {

  public record FichaDeHoje(long id, String nome, String descricao, List<Item> exercicios) {}

  public record Item(
      long exercicioId,
      String nome,
      int series,
      int repeticoes,
      int descansoSegundos,
      boolean pesoDoCorpo,
      BigDecimal ultimaCarga) {}

  public static TreinoDoDiaResponse de(TreinoDoDia treino) {
    return new TreinoDoDiaResponse(
        treino.dia(),
        treino.ficha() == null ? null : ficha(treino.ficha(), treino.ultimasCargas()),
        treino.sessoes().stream().map(SessaoResponse::de).toList());
  }

  private static FichaDeHoje ficha(Ficha ficha, Map<Long, BigDecimal> ultimas) {
    return new FichaDeHoje(
        ficha.id(),
        ficha.nome(),
        ficha.descricao(),
        ficha.exercicios().stream().map(e -> item(e, ultimas)).toList());
  }

  private static Item item(ExercicioDaFicha e, Map<Long, BigDecimal> ultimas) {
    return new Item(
        e.exercicioId(),
        e.nome(),
        e.series(),
        e.repeticoes(),
        e.descansoSegundos(),
        e.pesoDoCorpo(),
        e.pesoDoCorpo() ? null : ultimas.get(e.exercicioId()));
  }
}
