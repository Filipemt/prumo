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
import org.springframework.dao.DuplicateKeyException;
import org.springframework.jdbc.core.simple.JdbcClient;

/** A V5 aplicada sobre um esquema à parte que já tem lançamentos. */
@SpringBootTest
@Import(TestcontainersConfiguration.class)
class MigracaoDaChaveTests {

  private static final String ESQUEMA = "migracao_da_chave";

  @Autowired DataSource banco;
  @Autowired JdbcClient jdbc;

  @Test
  @DisplayName("a V5 preserva os lançamentos, aceita vários sem chave e recusa chave repetida")
  void sobreBancoComDados() {
    migrar("4");
    inserir("usuario (email, nome)", "'ficticia@example.com', 'Pessoa Fictícia'");
    lancar("RECEITA", "950.00", "null");
    lancar("GASTO", "12.34", "1");
    lancar("AJUSTE_SALDO", "-50.00", "null");
    String antes = retrato();

    migrar("latest");

    assertThat(retrato()).isEqualTo(antes);
    assertThat(contar("chave is null")).isEqualTo(3);
    lancar("RECEITA", "1.00", "null");
    String chave = "'123e4567-e89b-12d3-a456-426614174000'";
    jdbc.sql("update " + ESQUEMA + ".lancamento set chave = " + chave + " where id = 1").update();
    assertThatThrownBy(() ->
            jdbc.sql("update " + ESQUEMA + ".lancamento set chave = " + chave + " where id = 2")
                .update())
        .isInstanceOf(DuplicateKeyException.class);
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

  private long contar(String condicao) {
    return jdbc.sql("select count(*) from " + ESQUEMA + ".lancamento where " + condicao)
        .query(Long.class)
        .single();
  }

  /** As colunas de antes da V5, sem a nova. */
  private String retrato() {
    return jdbc.sql(
            "select string_agg(row(id, usuario_id, tipo, valor, data, categoria_id, descricao,"
                + " criado_em)::text, ';' order by id) from "
                + ESQUEMA
                + ".lancamento")
        .query(String.class)
        .single();
  }
}
