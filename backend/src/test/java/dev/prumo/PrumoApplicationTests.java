package dev.prumo;

import static org.assertj.core.api.Assertions.assertThat;

import java.sql.Connection;
import java.sql.DatabaseMetaData;
import java.sql.SQLException;
import javax.sql.DataSource;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.testcontainers.postgresql.PostgreSQLContainer;

@SpringBootTest
@Import(TestcontainersConfiguration.class)
class PrumoApplicationTests {

  @Autowired private DataSource dataSource;

  @Autowired private PostgreSQLContainer postgres;

  @Autowired private Flyway flyway;

  @Autowired private JdbcClient jdbc;

  @Test
  @DisplayName("CA6: os testes usam o PostgreSQL do Testcontainers, e não H2 nem o banco local")
  void usaPostgresqlDoTestcontainers() throws SQLException {
    try (Connection connection = dataSource.getConnection()) {
      DatabaseMetaData metaData = connection.getMetaData();

      assertThat(metaData.getDatabaseProductName()).isEqualTo("PostgreSQL");
      assertThat(metaData.getURL()).isEqualTo(postgres.getJdbcUrl());
    }
  }

  @Test
  @DisplayName("CA3: o contexto sobe e o Flyway migra o banco do container sem erro")
  void flywayMigraOBancoDoContainer() throws SQLException {
    try (Connection connection = flyway.getConfiguration().getDataSource().getConnection()) {
      assertThat(connection.getMetaData().getURL()).isEqualTo(postgres.getJdbcUrl());
    }
    assertThat(flyway.validateWithResult().validationSuccessful).isTrue();
  }

  @Test
  @DisplayName("PRUMO-8 CA9: fora do perfil local, o banco recém-migrado não tem usuário")
  void bancoNovoSemUsuarioForaDoPerfilLocal() {
    assertThat(jdbc.sql("select count(*) from usuario").query(Long.class).single()).isZero();
  }
}
