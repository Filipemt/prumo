package dev.prumo.treino.repository;

import java.math.BigDecimal;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Collection;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

/** Toda consulta filtra pelo dono. */
@Repository
public class CargaRepository {

  private static final String ULTIMAS =
      """
      select distinct on (e.exercicio_id) e.exercicio_id, e.carga
      from sessao_exercicio e
      join sessao_treino s on s.id = e.sessao_id and s.usuario_id = e.usuario_id
      where e.usuario_id = :dono and e.exercicio_id in (:exercicios)
        and e.feito and e.carga is not null
        and %s
        and (s.inicio, s.id) < (:inicio, :sessao)
      order by e.exercicio_id, s.inicio desc, s.id desc, e.posicao desc
      """
          .formatted(SessaoRepository.ENCERRADA);

  private final JdbcClient jdbc;

  CargaRepository(JdbcClient jdbc) {
    this.jdbc = jdbc;
  }

  /**
   * A carga marcada no treino encerrado mais recente, em qualquer ficha. Só contam os treinos
   * anteriores ao par início e identificador informado. Com o exercício repetido no treino, vale o
   * de posição maior.
   */
  public Map<Long, BigDecimal> ultimas(
      long dono, Collection<Long> exercicios, LocalDate hoje, Instant inicio, long sessao) {
    if (exercicios.isEmpty()) {
      return Map.of();
    }
    record Carga(long exercicio, BigDecimal valor) {}
    return jdbc
        .sql(ULTIMAS)
        .param("dono", dono)
        .param("exercicios", exercicios)
        .param("hoje", hoje)
        .param("inicio", Timestamp.from(inicio))
        .param("sessao", sessao)
        .query((row, n) -> new Carga(row.getLong("exercicio_id"), row.getBigDecimal("carga")))
        .list()
        .stream()
        .collect(Collectors.toMap(Carga::exercicio, Carga::valor));
  }
}
