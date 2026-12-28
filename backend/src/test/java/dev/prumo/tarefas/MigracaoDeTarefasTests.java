package dev.prumo.tarefas;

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

/** A V6 aplicada sobre um esquema à parte que já tem usuário e lançamento. */
@SpringBootTest
@Import(TestcontainersConfiguration.class)
class MigracaoDeTarefasTests {

  private static final String ESQUEMA = "migracao_de_tarefas";

  @Autowired DataSource banco;
  @Autowired JdbcClient jdbc;

  @Test
  @DisplayName("a V6 preserva o que havia e o banco recusa dado incoerente")
  void sobreBancoComDados() {
    migrar("5");
    inserir("usuario (email, nome)", "'ficticia@example.com', 'Pessoa Fictícia'");
    inserir("lancamento (usuario_id, tipo, valor, data)", "1, 'RECEITA', 10, date '2026-12-01'");

    migrar("latest");

    assertThat(
            jdbc.sql("select valor::text from " + ESQUEMA + ".lancamento")
                .query(String.class)
                .single())
        .isEqualTo("10.00");
    tarefa("'AVULSA', 'Fictícia', date '2026-12-30'");
    tarefa("'DIARIA', 'Fictícia', null");
    assertRecusa(() -> tarefa("'DIARIA', 'Fictícia', date '2026-12-30'"));
    assertRecusa(() -> tarefa("'SEMANAL', 'Fictícia', null"));
    assertRecusa(() -> tarefa("'DIARIA', '', null"));
    concluir();
    assertRecusa(this::concluir);
  }

  private void tarefa(String tipoTituloPrazo) {
    inserir(
        "tarefa (usuario_id, tipo, titulo, prazo, dia_de_referencia, posicao)",
        "1, " + tipoTituloPrazo + ", date '2026-12-22', 1");
  }

  private void concluir() {
    inserir(
        "conclusao (usuario_id, tarefa_id, dia, titulo)", "1, 1, date '2026-12-22', 'Fictícia'");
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
