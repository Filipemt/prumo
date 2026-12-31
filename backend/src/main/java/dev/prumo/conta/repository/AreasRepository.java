package dev.prumo.conta.repository;

import dev.prumo.conta.model.Areas;
import dev.prumo.conta.model.AreasDoUsuario;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.Optional;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
public class AreasRepository {

  private final JdbcClient jdbc;

  AreasRepository(JdbcClient jdbc) {
    this.jdbc = jdbc;
  }

  public Optional<AreasDoUsuario> buscar(long usuarioId) {
    return jdbc.sql(
            """
            select usa_financas, usa_treino, usa_tarefas, usa_agenda, areas_escolhidas_em
              from usuario where id = ?
            """)
        .param(usuarioId)
        .query((row, n) ->
            new AreasDoUsuario(
                new Areas(
                    row.getBoolean("usa_financas"),
                    row.getBoolean("usa_treino"),
                    row.getBoolean("usa_tarefas"),
                    row.getBoolean("usa_agenda")),
                row.getObject("areas_escolhidas_em") != null))
        .optional();
  }

  /** Falso quando o usuário não existe. */
  public boolean gravar(long usuarioId, Areas areas, Instant escolhidasEm) {
    return jdbc.sql(
                """
                update usuario
                   set usa_financas = ?, usa_treino = ?, usa_tarefas = ?, usa_agenda = ?,
                       areas_escolhidas_em = ?
                 where id = ?
                """)
            .params(
                areas.financas(),
                areas.treino(),
                areas.tarefas(),
                areas.agenda(),
                Timestamp.from(escolhidasEm),
                usuarioId)
            .update()
        > 0;
  }
}
