package dev.prumo.treino.model;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

/**
 * Um treino feito ou em andamento, com os nomes da época.
 *
 * @param fim {@code null} quando não foi concluído
 * @param exercicios na ordem do treino
 */
public record Sessao(
    long id,
    long fichaId,
    String fichaNome,
    LocalDate dia,
    Instant inicio,
    Instant fim,
    List<ExercicioDaSessao> exercicios) {

  /** Só o treino não concluído de hoje; o de um dia anterior está encerrado. */
  public boolean emAndamento(LocalDate hoje) {
    return fim == null && dia.equals(hoje);
  }

  /** {@code null} quando não foi concluído. */
  public Long duracaoSegundos() {
    return fim == null ? null : Duration.between(inicio, fim).toSeconds();
  }

  public Sessao com(List<ExercicioDaSessao> novos) {
    return new Sessao(id, fichaId, fichaNome, dia, inicio, fim, novos);
  }
}
