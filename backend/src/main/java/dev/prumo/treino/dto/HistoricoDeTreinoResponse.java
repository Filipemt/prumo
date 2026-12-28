package dev.prumo.treino.dto;

import dev.prumo.treino.model.ExercicioDaFicha;
import dev.prumo.treino.model.ExercicioDaSessao;
import dev.prumo.treino.model.PaginaDeTreino;
import dev.prumo.treino.model.Sessao;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record HistoricoDeTreinoResponse(List<Treino> treinos, Long proximo) {

  public record Treino(
      long id, String fichaNome, LocalDate dia, Long duracaoSegundos, List<Feito> exercicios) {

    static Treino de(Sessao sessao) {
      return new Treino(
          sessao.id(),
          sessao.fichaNome(),
          sessao.dia(),
          sessao.duracaoSegundos(),
          sessao.exercicios().stream().map(Feito::de).toList());
    }
  }

  public record Feito(
      int posicao,
      long exercicioId,
      String nome,
      int series,
      int repeticoes,
      boolean pesoDoCorpo,
      BigDecimal carga) {

    static Feito de(ExercicioDaSessao e) {
      ExercicioDaFicha planejado = e.planejado();
      return new Feito(
          e.posicao(),
          planejado.exercicioId(),
          planejado.nome(),
          planejado.series(),
          planejado.repeticoes(),
          planejado.pesoDoCorpo(),
          e.carga());
    }
  }

  public static HistoricoDeTreinoResponse de(PaginaDeTreino<Sessao> pagina) {
    return new HistoricoDeTreinoResponse(
        pagina.itens().stream().map(Treino::de).toList(), pagina.proximo());
  }
}
