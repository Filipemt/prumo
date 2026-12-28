package dev.prumo.conta.repository;

import dev.prumo.conta.model.ConexaoGoogleAgenda;
import java.sql.Timestamp;
import java.util.Optional;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

/** Toda consulta filtra pelo dono. */
@Repository
public class ConexaoGoogleAgendaRepository {

  private final JdbcClient jdbc;

  ConexaoGoogleAgendaRepository(JdbcClient jdbc) {
    this.jdbc = jdbc;
  }

  public Optional<ConexaoGoogleAgenda> buscar(long usuarioId) {
    return jdbc.sql(
            "select refresh_token, access_token, access_token_expira_em"
                + " from conexao_google_agenda where usuario_id = ?")
        .param(usuarioId)
        .query((row, n) -> {
          Timestamp expira = row.getTimestamp("access_token_expira_em");
          return new ConexaoGoogleAgenda(
              row.getBytes("refresh_token"),
              row.getBytes("access_token"),
              expira == null ? null : expira.toInstant());
        })
        .optional();
  }

  public void gravar(long usuarioId, ConexaoGoogleAgenda conexao) {
    jdbc.sql(
            "insert into conexao_google_agenda"
                + " (usuario_id, refresh_token, access_token, access_token_expira_em)"
                + " values (?, ?, ?, ?) on conflict (usuario_id) do update set"
                + " refresh_token = excluded.refresh_token,"
                + " access_token = excluded.access_token,"
                + " access_token_expira_em = excluded.access_token_expira_em,"
                + " conectada_em = now()")
        .params(
            usuarioId,
            conexao.refreshToken(),
            conexao.accessToken(),
            Timestamp.from(conexao.expiraEm()))
        .update();
  }

  /** Só altera se a conexão ainda é a que foi lida: outra autorização no meio-tempo prevalece. */
  public void renovar(long usuarioId, byte[] refreshLido, ConexaoGoogleAgenda conexao) {
    jdbc.sql(
            "update conexao_google_agenda set refresh_token = ?, access_token = ?,"
                + " access_token_expira_em = ? where usuario_id = ? and refresh_token = ?")
        .params(
            conexao.refreshToken(),
            conexao.accessToken(),
            Timestamp.from(conexao.expiraEm()),
            usuarioId,
            refreshLido)
        .update();
  }

  /** Apaga os tokens que o Google não aceita mais, com a mesma guarda de {@link #renovar}. */
  public void perderAcesso(long usuarioId, byte[] refreshLido) {
    jdbc.sql(
            "update conexao_google_agenda set refresh_token = null, access_token = null,"
                + " access_token_expira_em = null where usuario_id = ? and refresh_token = ?")
        .params(usuarioId, refreshLido)
        .update();
  }
}
