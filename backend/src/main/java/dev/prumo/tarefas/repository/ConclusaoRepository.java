package dev.prumo.tarefas.repository;

import java.time.LocalDate;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

/** Toda consulta filtra pelo dono. */
@Repository
public class ConclusaoRepository {

  private final JdbcClient jdbc;

  ConclusaoRepository(JdbcClient jdbc) {
    this.jdbc = jdbc;
  }

  /** Repetida no mesmo dia, nada muda. */
  public void gravar(long dono, long tarefa, LocalDate dia, String titulo) {
    jdbc.sql(
            """
            insert into conclusao (usuario_id, tarefa_id, dia, titulo)
            values (?, ?, ?, ?)
            on conflict (tarefa_id, dia) do nothing
            """)
        .params(dono, tarefa, dia, titulo)
        .update();
  }

  public void apagar(long dono, long tarefa, LocalDate dia) {
    jdbc.sql("delete from conclusao where usuario_id = ? and tarefa_id = ? and dia = ?")
        .params(dono, tarefa, dia)
        .update();
  }

  public void renomear(long dono, long tarefa, LocalDate dia, String titulo) {
    jdbc.sql("update conclusao set titulo = ? where usuario_id = ? and tarefa_id = ? and dia = ?")
        .params(titulo, dono, tarefa, dia)
        .update();
  }
}
