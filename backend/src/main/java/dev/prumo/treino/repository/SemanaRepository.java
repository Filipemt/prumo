package dev.prumo.treino.repository;

import dev.prumo.treino.model.DiaDaSemana;
import dev.prumo.treino.model.FichaDoDia;
import java.util.List;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

/** Toda consulta filtra pelo dono. */
@Repository
public class SemanaRepository {

  private final JdbcClient jdbc;

  SemanaRepository(JdbcClient jdbc) {
    this.jdbc = jdbc;
  }

  /** Só os dias com ficha. */
  public List<FichaDoDia> listar(long dono) {
    return jdbc.sql(
            """
            select p.dia_semana, f.id, f.nome
            from plano_semana p
            join ficha f on f.id = p.ficha_id and f.usuario_id = p.usuario_id
            where p.usuario_id = ?
            order by p.dia_semana
            limit 7
            """)
        .param(dono)
        .query((row, n) ->
            new FichaDoDia(
                DiaDaSemana.values()[row.getInt("dia_semana") - 1],
                row.getLong("id"),
                row.getString("nome")))
        .list();
  }

  public void escolher(long dono, DiaDaSemana dia, long ficha) {
    jdbc.sql(
            """
            insert into plano_semana (usuario_id, dia_semana, ficha_id) values (?, ?, ?)
            on conflict (usuario_id, dia_semana) do update set ficha_id = excluded.ficha_id
            """)
        .params(dono, dia.numero(), ficha)
        .update();
  }

  public void descansar(long dono, DiaDaSemana dia) {
    jdbc.sql("delete from plano_semana where usuario_id = ? and dia_semana = ?")
        .params(dono, dia.numero())
        .update();
  }

  public void retirar(long dono, long ficha) {
    jdbc.sql("delete from plano_semana where usuario_id = ? and ficha_id = ?")
        .params(dono, ficha)
        .update();
  }
}
