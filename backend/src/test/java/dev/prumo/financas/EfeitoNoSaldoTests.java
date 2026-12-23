package dev.prumo.financas;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.http.HttpResponse;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import tools.jackson.databind.JsonNode;

class EfeitoNoSaldoTests extends TesteDeResumo {

  @ParameterizedTest
  @CsvSource({"GASTO,-20.00", "RECEITA,20.00", "INVESTIMENTO,-20.00", "RESGATE,20.00"})
  @DisplayName("cada lançamento traz o efeito dele no saldo, com sinal")
  void porTipo(String tipo, String efeito) {
    criar(dona, "INVESTIMENTO", "20.00", "2026-12-01");

    JsonNode criado = criar(dona, tipo, "20.00", "2026-12-02").get("lancamento");

    assertEfeito(criado, efeito);
    assertThat(criado.get("valor").decimalValue()).isEqualByComparingTo("20.00");
  }

  @Test
  @DisplayName("o efeito vem na leitura, na edição, na listagem e no resumo")
  void emTodasAsRespostas() {
    long id = criarId("GASTO", "20.00", "2026-12-22");

    HttpResponse<String> editado = editar(dona, id, corpo("GASTO", "21.00", "2026-12-22"));

    assertEfeito(json(editado).get("lancamento"), "-21.00");
    assertEfeito(json(dona.get(LANCAMENTOS + "/" + id)), "-21.00");
    assertEfeito(json(dona.get(LANCAMENTOS + "?mes=2026-12")).get("itens").get(0), "-21.00");
    assertEfeito(resumo("2026-12").get("ultimosLancamentos").get(0), "-21.00");
    assertEfeito(resumo("2026-12").get("hoje").get("gastos").get(0), "-21.00");
  }

  private static void assertEfeito(JsonNode lancamento, String efeito) {
    assertThat(lancamento.get("efeitoNoSaldo").decimalValue()).isEqualByComparingTo(efeito);
  }
}
