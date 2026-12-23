package dev.prumo.financas;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.JsonNode;

class ResumoComMuitosGastosTests extends TesteDeResumo {

  @Test
  @DisplayName("CA1: a lista de hoje para em 100, e o total e a quantidade contam todos")
  void listaDeHojeTemTeto() {
    jdbc.sql(
            """
            insert into lancamento (usuario_id, tipo, valor, categoria_id, data)
            select u.id, 'GASTO', 0.01, :categoria, date '2026-12-22'
            from usuario u, generate_series(1, 101)
            """)
        .param("categoria", categoria("Mercado"))
        .update();

    JsonNode hoje = resumo(dona, "").get("hoje");

    assertThat(hoje.get("gastos")).hasSize(100);
    assertThat(hoje.get("quantidade").asLong()).isEqualTo(101);
    assertThat(hoje.get("gasto").decimalValue()).isEqualByComparingTo("1.01");
  }
}
