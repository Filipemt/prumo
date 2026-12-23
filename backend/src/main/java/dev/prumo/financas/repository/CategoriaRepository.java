package dev.prumo.financas.repository;

import dev.prumo.financas.model.Categoria;
import java.util.List;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
public class CategoriaRepository {

  private final JdbcClient jdbc;

  CategoriaRepository(JdbcClient jdbc) {
    this.jdbc = jdbc;
  }

  /** Na ordem em que foram cadastradas. São poucas, mas a lista tem teto. */
  public List<Categoria> listar() {
    return jdbc.sql("select id, nome from categoria order by id limit 100")
        .query((row, n) -> new Categoria(row.getLong("id"), row.getString("nome")))
        .list();
  }

  public boolean existe(long id) {
    return jdbc.sql("select exists (select 1 from categoria where id = ?)")
        .param(id)
        .query(Boolean.class)
        .single();
  }
}
