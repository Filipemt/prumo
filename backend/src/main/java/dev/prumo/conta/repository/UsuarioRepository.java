package dev.prumo.conta.repository;

import dev.prumo.conta.model.Cadastro;
import dev.prumo.conta.model.Usuario;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
public class UsuarioRepository {

  private final JdbcClient jdbc;

  UsuarioRepository(JdbcClient jdbc) {
    this.jdbc = jdbc;
  }

  /** Grava no primeiro acesso; nos seguintes devolve o registro existente. */
  public Cadastro gravarSeNovo(String email, String nome) {
    int gravados =
        jdbc.sql("insert into usuario (email, nome) values (?, ?) on conflict (email) do nothing")
            .params(email, nome)
            .update();
    Usuario usuario =
        jdbc.sql("select id, nome, email from usuario where email = ?")
            .param(email)
            .query((row, n) ->
                new Usuario(row.getLong("id"), row.getString("nome"), row.getString("email")))
            .single();
    return new Cadastro(usuario, gravados > 0);
  }
}
