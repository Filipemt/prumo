package dev.prumo.conta;

import static org.assertj.core.api.Assertions.assertThat;

import dev.prumo.TestcontainersConfiguration;
import javax.sql.DataSource;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.simple.JdbcClient;

/** A V21 aplicada sobre um esquema à parte que já tem usuário. */
@SpringBootTest
@Import(TestcontainersConfiguration.class)
class MigracaoDasAreasTests {

  private static final String ESQUEMA = "migracao_das_areas";

  @Autowired DataSource banco;
  @Autowired JdbcClient jdbc;

  @Test
  @DisplayName("conta existente fica com as quatro áreas ligadas e sem escolha registrada")
  void sobreBancoComDados() {
    migrar("20");
    jdbc.sql(
            "insert into "
                + ESQUEMA
                + ".usuario (email, nome) values ('ficticia@example.com', 'Pessoa Fictícia')")
        .update();

    migrar("21");

    var conta =
        jdbc.sql(
                "select usa_financas and usa_treino and usa_tarefas and usa_agenda as ligadas,"
                    + " areas_escolhidas_em is null as sem_escolha from "
                    + ESQUEMA
                    + ".usuario")
            .query((row, n) ->
                new boolean[] {row.getBoolean("ligadas"), row.getBoolean("sem_escolha")})
            .single();
    assertThat(conta).containsExactly(true, true);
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
