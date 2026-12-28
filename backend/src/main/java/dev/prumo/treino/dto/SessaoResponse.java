package dev.prumo.treino.dto;

import dev.prumo.treino.model.ExercicioDaFicha;
import dev.prumo.treino.model.ExercicioDaSessao;
import dev.prumo.treino.model.Sessao;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

/** {@code fim} nulo é treino em andamento. */
public record SessaoResponse(
    long id,
    long fichaId,
    String fichaNome,
    LocalDate dia,
    Instant inicio,
    Instant fim,
    Long duracaoSegundos,
    List<Item> exercicios) {

  public record Item(
      int posicao,
      long exercicioId,
      String nome,
      int series,
      int repeticoes,
      int descansoSegundos,
      boolean pesoDoCorpo,
      boolean feito,
      BigDecimal carga,
      BigDecimal ultimaCarga) {

    static Item de(ExercicioDaSessao e) {
      ExercicioDaFicha planejado = e.planejado();
      return new Item(
          e.posicao(),
          planejado.exercicioId(),
          planejado.nome(),
          planejado.series(),
          planejado.repeticoes(),
          planejado.descansoSegundos(),
          planejado.pesoDoCorpo(),
          e.feito(),
          e.carga(),
          e.ultimaCarga());
    }
  }

  public static SessaoResponse de(Sessao sessao) {
    return new SessaoResponse(
        sessao.id(),
        sessao.fichaId(),
        sessao.fichaNome(),
        sessao.dia(),
        sessao.inicio(),
        sessao.fim(),
        sessao.duracaoSegundos(),
        sessao.exercicios().stream().map(Item::de).toList());
  }
}
