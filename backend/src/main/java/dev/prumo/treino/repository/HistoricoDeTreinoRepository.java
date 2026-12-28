package dev.prumo.treino.repository;

import dev.prumo.treino.model.CargaDoTreino;
import dev.prumo.treino.model.Corte;
import java.sql.Timestamp;
import java.time.LocalDate;
import java.util.List;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

/** Toda consulta filtra pelo dono. */
@Repository
public class HistoricoDeTreinoRepository {

  /** Uma linha por treino: no exercício repetido, a posição maior que tenha carga. */
  private static final String CARGAS =
      """
      select distinct on (s.inicio, s.id) s.id, s.dia, e.carga
      from sessao_treino s
      join sessao_exercicio e on e.sessao_id = s.id and e.usuario_id = s.usuario_id
      where s.usuario_id = :dono and e.exercicio_id = :exercicio and e.feito
        and %s
        and (s.inicio, s.id) < (:inicio, :sessao)
      order by s.inicio desc, s.id desc, e.carga is null, e.posicao desc
      limit :limite
      """
          .formatted(SessaoRepository.ENCERRADA);

  private final JdbcClient jdbc;

  HistoricoDeTreinoRepository(JdbcClient jdbc) {
    this.jdbc = jdbc;
  }

  /** Os treinos encerrados em que o exercício foi marcado, o mais recente primeiro. */
  public List<CargaDoTreino> cargas(
      long dono, long exercicio, LocalDate hoje, Corte corte, int limite) {
    return jdbc.sql(CARGAS)
        .param("dono", dono)
        .param("exercicio", exercicio)
        .param("hoje", hoje)
        .param("inicio", Timestamp.from(corte.inicio()))
        .param("sessao", corte.sessao())
        .param("limite", limite)
        .query((row, n) ->
            new CargaDoTreino(
                row.getLong("id"),
                row.getObject("dia", LocalDate.class),
                row.getBigDecimal("carga")))
        .list();
  }
}
