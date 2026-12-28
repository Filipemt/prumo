package dev.prumo.conta;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import dev.prumo.TestcontainersConfiguration;
import javax.sql.DataSource;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.simple.JdbcClient;

/** A V20 aplicada sobre um esquema à parte que já tem usuário. */
@SpringBootTest
@Import(TestcontainersConfiguration.class)
class MigracaoDaAgendaTests {

  private static final String ESQUEMA = "migracao_da_agenda";

  @Autowired DataSource banco;
  @Autowired JdbcClient jdbc;

  @Test
  @DisplayName("a V20 preserva o que havia e o banco recusa conexão incoerente")
  void sobreBancoComDados() {
    migrar("6");
    jdbc.sql(
            "insert into "
                + ESQUEMA
                + ".usuario (email, nome)"
                + " values ('ficticia@example.com', 'Pessoa Fictícia')")
        .update();

    migrar("20");

    assertThat(jdbc.sql("select count(*) from " + ESQUEMA + ".usuario").query(Long.class).single())
        .isEqualTo(1);
    assertRecusa("1, '\\x01', null, null");
    assertRecusa("1, null, '\\x01', now()");
    assertRecusa("99, null, null, null");
    inserir("1, '\\x01', '\\x02', now()");
    assertRecusa("1, null, null, null");
  }

  private void assertRecusa(String valores) {
    assertThatThrownBy(() -> inserir(valores)).isInstanceOf(DataIntegrityViolationException.class);
  }

  private void inserir(String valores) {
    jdbc.sql(
            "insert into "
                + ESQUEMA
                + ".conexao_google_agenda"
                + " (usuario_id, refresh_token, access_token, access_token_expira_em)"
                + " values ("
                + valores
                + ")")
        .update();
  }

  private void migrar(String ate) {
    Flyway.configure()
        .dataSource(banco)
        .schemas(ESQUEMA)
        .defaultSchema(ESQUEMA)
        .target(ate)
        .load()
        .migrate();
  }
}
