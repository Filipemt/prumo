package dev.prumo.treino;

import static org.assertj.core.api.Assertions.assertThat;

import dev.prumo.TestcontainersConfiguration;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import java.util.regex.Pattern;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.core.io.Resource;
import org.springframework.core.io.support.PathMatchingResourcePatternResolver;
import org.springframework.jdbc.core.simple.JdbcClient;

/**
 * As áreas numeram as migrações em faixas, e uma faixa maior pode chegar antes. O banco que já a
 * aplicou precisa aceitar as anteriores, com a configuração da própria aplicação.
 */
@SpringBootTest
@Import(TestcontainersConfiguration.class)
class MigracaoForaDeOrdemTests {

  private static final String ESQUEMA = "migracao_fora_de_ordem";

  /** O que existia antes do treino: até a V6 e a V20 da agenda. */
  private static final Pattern ANTES_DO_TREINO = Pattern.compile("V([1-6]|20)__.*");

  @Autowired Flyway daAplicacao;
  @Autowired JdbcClient jdbc;

  @Test
  @DisplayName("um banco que já tem a V20 aplica a V7 e sobe")
  void aplicaAnteriorDepois(@TempDir Path anteriores) throws IOException {
    for (Resource migracao :
        new PathMatchingResourcePatternResolver().getResources("classpath:db/migration/*.sql")) {
      if (ANTES_DO_TREINO.matcher(migracao.getFilename()).matches()) {
        Files.write(anteriores.resolve(migracao.getFilename()), migracao.getContentAsByteArray());
      }
    }
    comoNaAplicacao("filesystem:" + anteriores).migrate();
    assertThat(versoes()).contains("20").doesNotContain("7");

    comoNaAplicacao("classpath:db/migration").migrate();

    assertThat(versoes()).contains("7", "20");
  }

  private Flyway comoNaAplicacao(String local) {
    return Flyway.configure()
        .configuration(daAplicacao.getConfiguration())
        .locations(local)
        .schemas(ESQUEMA)
        .defaultSchema(ESQUEMA)
        .load();
  }

  private List<String> versoes() {
    return jdbc.sql(
            "select version from " + ESQUEMA + ".flyway_schema_history where version is not null")
        .query(String.class)
        .list();
  }
}
