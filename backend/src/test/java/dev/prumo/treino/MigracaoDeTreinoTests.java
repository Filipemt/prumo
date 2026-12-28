package dev.prumo.treino;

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

/** A V7 aplicada sobre um esquema à parte que já tem usuário e tarefa. */
@SpringBootTest
@Import(TestcontainersConfiguration.class)
class MigracaoDeTreinoTests {

  private static final String ESQUEMA = "migracao_de_treino";

  @Autowired DataSource banco;
  @Autowired JdbcClient jdbc;

  @Test
  @DisplayName("a V7 preserva o que havia e o banco recusa dado incoerente")
  void sobreBancoComDados() {
    migrar("6");
    inserir("usuario (email, nome)", "'ficticia@example.com', 'Pessoa Fictícia'");
    inserir(
        "tarefa (usuario_id, tipo, titulo, dia_de_referencia, posicao)",
        "1, 'DIARIA', 'Fictícia', date '2026-12-22', 1");

    migrar("7");

    assertThat(jdbc.sql("select titulo from " + ESQUEMA + ".tarefa").query(String.class).single())
        .isEqualTo("Fictícia");
    exercicio("'Supino', 'supino'");
    assertRecusa(() -> exercicio("'SUPINO', 'supino'"));
    inserir("ficha (usuario_id, nome)", "1, 'A'");
    assertRecusa(() -> inserir("ficha (usuario_id, nome)", "1, ''"));
    item("1, 1, 0, false");
    assertRecusa(() -> item("2, 0, 0, false"));
    assertRecusa(() -> item("3, 1, -1, false"));
    dia("1");
    assertRecusa(() -> dia("1"));
    assertRecusa(() -> dia("8"));
  }

  private void exercicio(String nomeChave) {
    inserir("exercicio (usuario_id, nome, chave)", "1, " + nomeChave);
  }

  /** Posição, séries, descanso e peso do corpo. */
  private void item(String valores) {
    String[] v = valores.split(", ");
    inserir(
        "ficha_exercicio (usuario_id, ficha_id, exercicio_id, posicao, series, repeticoes,"
            + " descanso_segundos, peso_do_corpo)",
        "1, 1, 1, %s, %s, 10, %s, %s".formatted((Object[]) v));
  }

  private void dia(String dia) {
    inserir("plano_semana (usuario_id, dia_semana, ficha_id)", "1, " + dia + ", 1");
  }

  private static void assertRecusa(Runnable escrita) {
    assertThatThrownBy(escrita::run).isInstanceOf(DataIntegrityViolationException.class);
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

  private void inserir(String tabelaEColunas, String valores) {
    jdbc.sql("insert into " + ESQUEMA + "." + tabelaEColunas + " values (" + valores + ")")
        .update();
  }
}
