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

/** A V8 aplicada sobre um esquema à parte que já tem ficha e exercício. */
@SpringBootTest
@Import(TestcontainersConfiguration.class)
class MigracaoDeSessaoTests {

  private static final String ESQUEMA = "migracao_de_sessao";

  @Autowired DataSource banco;
  @Autowired JdbcClient jdbc;

  @Test
  @DisplayName("a V8 preserva o que havia e o banco recusa sessão incoerente")
  void sobreBancoComDados() {
    migrar("7");
    inserir("usuario (email, nome)", "'ficticia@example.com', 'Pessoa Fictícia'");
    inserir("exercicio (usuario_id, nome, chave)", "1, 'Supino', 'supino'");
    inserir("ficha (usuario_id, nome)", "1, 'A'");

    migrar("8");

    assertThat(jdbc.sql("select nome from " + ESQUEMA + ".ficha").query(String.class).single())
        .isEqualTo("A");
    sessao("date '2026-12-22', now(), null");
    assertRecusa(() -> sessao("date '2026-12-22', now(), null"));
    sessao("date '2026-12-22', now(), now()");
    sessao("date '2026-12-23', now(), null");
    assertRecusa(() -> sessao("date '2026-12-24', now(), now() - interval '1 second'"));
    item("1, false, true, 0");
    assertRecusa(() -> item("2, false, true, -0.01"));
    assertRecusa(() -> item("3, true, true, 10"));
    assertRecusa(() -> item("1, false, false, null"));
  }

  private void sessao(String diaInicioFim) {
    inserir(
        "sessao_treino (usuario_id, ficha_id, ficha_nome, dia, inicio, fim)",
        "1, 1, 'A', " + diaInicioFim);
  }

  /** Posição, peso do corpo, feito e carga. */
  private void item(String valores) {
    String[] v = valores.split(", ");
    inserir(
        "sessao_exercicio (usuario_id, sessao_id, exercicio_id, nome, series, repeticoes,"
            + " descanso_segundos, posicao, peso_do_corpo, feito, carga)",
        "1, 1, 1, 'Supino', 3, 10, 60, %s, %s, %s, %s".formatted((Object[]) v));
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
