package dev.prumo.conta;

import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;
import java.sql.Statement;
import org.testcontainers.postgresql.PostgreSQLContainer;

/** Falhas reais do PostgreSQL ao ler a sessão. Fechar o retorno desfaz a falha. */
enum FalhaDoBanco {
  ERRO_DE_SQL {
    @Override
    AutoCloseable provocar(PostgreSQLContainer postgres) throws SQLException {
      executar(postgres, postgres.getDatabaseName(), "alter table spring_session rename to fora");
      return () ->
          executar(
              postgres, postgres.getDatabaseName(), "alter table fora rename to spring_session");
    }
  },
  TEMPO_ESGOTADO {
    @Override
    AutoCloseable provocar(PostgreSQLContainer postgres) throws SQLException {
      Connection trava = conectar(postgres, postgres.getDatabaseName());
      trava.setAutoCommit(false);
      try (Statement comando = trava.createStatement()) {
        comando.execute("lock table spring_session in access exclusive mode");
      }
      return trava::close;
    }
  },
  CONEXAO_RECUSADA {
    @Override
    AutoCloseable provocar(PostgreSQLContainer postgres) throws SQLException {
      String banco = postgres.getDatabaseName();
      executar(postgres, "postgres", "alter database " + banco + " allow_connections false");
      executar(
          postgres,
          "postgres",
          "select pg_terminate_backend(pid) from pg_stat_activity where datname = '" + banco + "'");
      return () ->
          executar(postgres, "postgres", "alter database " + banco + " allow_connections true");
    }
  };

  abstract AutoCloseable provocar(PostgreSQLContainer postgres) throws SQLException;

  private static Connection conectar(PostgreSQLContainer postgres, String banco)
      throws SQLException {
    String url =
        "jdbc:postgresql://%s:%d/%s"
            .formatted(postgres.getHost(), postgres.getMappedPort(5432), banco);
    return DriverManager.getConnection(url, postgres.getUsername(), postgres.getPassword());
  }

  private static void executar(PostgreSQLContainer postgres, String banco, String sql)
      throws SQLException {
    try (Connection conexao = conectar(postgres, banco);
        Statement comando = conexao.createStatement()) {
      comando.execute(sql);
    }
  }
}
