package dev.prumo.financas;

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

/** As migrações aplicadas em um esquema à parte, parando antes do ajuste para inserir dados. */
@SpringBootTest
@Import(TestcontainersConfiguration.class)
class MigracaoDoAjusteTests {

  private static final String ESQUEMA = "migracao_do_ajuste";

  @Autowired DataSource banco;
  @Autowired JdbcClient jdbc;

  @Test
  @DisplayName("a migração do ajuste preserva os lançamentos e mantém as regras dos outros tipos")
  void sobreBancoComDados() {
    migrar("3");
    inserir("usuario (email, nome)", "'ficticia@example.com', 'Pessoa Fictícia'");
    lancar("RECEITA", "950.00", "null");
    lancar("GASTO", "12.34", "1");
    lancar("INVESTIMENTO", "100.00", "null");
    lancar("RESGATE", "40.00", "null");
    String antes = retrato();

    // Até a V4, a do ajuste: as migrações seguintes têm os próprios testes.
    migrar("4");

    assertThat(retrato()).isEqualTo(antes);
    lancar("AJUSTE_SALDO", "-50.00", "null");
    lancar("AJUSTE_INVESTIDO", "7.00", "null");
    for (String tipo : new String[] {"GASTO", "RECEITA", "INVESTIMENTO", "RESGATE"}) {
      String categoria = tipo.equals("GASTO") ? "1" : "null";
      assertRecusado(tipo, "-1.00", categoria);
      assertRecusado(tipo, "0.00", categoria);
    }
    assertRecusado("AJUSTE_SALDO", "0.00", "null");
    assertRecusado("AJUSTE_INVESTIDO", "0.00", "null");
    assertRecusado("AJUSTE_SALDO", "1.00", "1");
    assertRecusado("OUTRO", "1.00", "null");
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

  private void lancar(String tipo, String valor, String categoria) {
    inserir(
        "lancamento (usuario_id, tipo, valor, categoria_id, data)",
        "1, '%s', %s, %s, date '2026-12-01'".formatted(tipo, valor, categoria));
  }

  private void assertRecusado(String tipo, String valor, String categoria) {
    assertThatThrownBy(() -> lancar(tipo, valor, categoria))
        .as(tipo + " " + valor)
        .isInstanceOf(DataIntegrityViolationException.class);
  }

  private String retrato() {
    return jdbc.sql("select string_agg(l::text, ';' order by id) from " + ESQUEMA + ".lancamento l")
        .query(String.class)
        .single();
  }
}
