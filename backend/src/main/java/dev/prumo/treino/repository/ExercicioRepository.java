package dev.prumo.treino.repository;

import dev.prumo.treino.model.Exercicio;
import java.util.List;
import java.util.Optional;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

/** Toda consulta filtra pelo dono. */
@Repository
public class ExercicioRepository {

  private final JdbcClient jdbc;

  ExercicioRepository(JdbcClient jdbc) {
    this.jdbc = jdbc;
  }

  /** O já cadastrado com a mesma chave mantém o nome que tem. */
  public long obterOuCriar(long dono, String nome, String chave) {
    jdbc.sql(
            """
            insert into exercicio (usuario_id, nome, chave) values (?, ?, ?)
            on conflict (usuario_id, chave) do nothing
            """)
        .params(dono, nome, chave)
        .update();
    return jdbc.sql("select id from exercicio where usuario_id = ? and chave = ?")
        .params(dono, chave)
        .query(Long.class)
        .single();
  }

  public boolean existe(long dono, long id) {
    return jdbc.sql("select exists (select 1 from exercicio where usuario_id = ? and id = ?)")
        .params(dono, id)
        .query(Boolean.class)
        .single();
  }

  public Optional<Exercicio> buscar(long dono, long id) {
    return jdbc.sql("select id, nome from exercicio where usuario_id = ? and id = ?")
        .params(dono, id)
        .query((row, n) -> new Exercicio(row.getLong("id"), row.getString("nome")))
        .optional();
  }

  /** O trecho é texto literal: {@code %} e {@code _} não são curingas. */
  public List<Exercicio> buscarPorTrecho(long dono, String trecho, int limite) {
    return jdbc.sql(
            """
            select id, nome from exercicio
            where usuario_id = :dono and strpos(chave, :trecho) > 0
            order by chave, id
            limit :limite
            """)
        .param("dono", dono)
        .param("trecho", trecho)
        .param("limite", limite)
        .query((row, n) -> new Exercicio(row.getLong("id"), row.getString("nome")))
        .list();
  }
}
