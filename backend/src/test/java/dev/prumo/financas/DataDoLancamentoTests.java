package dev.prumo.financas;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.http.HttpResponse;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import tools.jackson.databind.JsonNode;

/** "Hoje" é o de America/Sao_Paulo (UTC-3), mesmo quando em UTC já é o dia seguinte. */
class DataDoLancamentoTests extends TesteDeFinancas {

  @ParameterizedTest
  @CsvSource({
    "2026-12-22T02:59:59Z, 2026-12-21, 2026-12-22",
    "2026-12-22T03:00:00Z, 2026-12-22, 2026-12-23",
    "2026-03-01T02:59:59Z, 2026-02-28, 2026-03-01",
    "2027-01-01T02:59:59Z, 2026-12-31, 2027-01-01"
  })
  @DisplayName("CA3: sem data vale hoje em São Paulo, e o dia seguinte é recusado")
  void viradas(String agora, String hoje, String amanha) {
    relogio.acertar(agora);

    HttpResponse<String> futuro = dona.post(LANCAMENTOS, corpo("GASTO", "1", amanha));
    JsonNode semData = criar(dona, "GASTO", "2", null);

    assertThat(futuro.statusCode()).isEqualTo(400);
    assertThat(json(futuro).get("erros").get("data").asString())
        .isEqualTo("A data não pode ser futura.");
    assertThat(semData.get("lancamento").get("data").asString()).isEqualTo(hoje);
    assertThat(semData.get("totais").get("mes").asString()).isEqualTo(hoje.substring(0, 7));
    assertTotais(semData.get("totais"), "-2", "0", "2");
    criar(dona, "GASTO", "1", hoje);
    assertThat(gravados()).isEqualTo(2);
  }

  @ParameterizedTest
  @CsvSource({
    "\"1899-12-31\", Informe uma data a partir de 1900-01-01.",
    "\"+999999999-01-01\", Valor inválido.",
    "\"9999-12-31\", A data não pode ser futura.",
    "\"\", Valor inválido.",
    "\"  \", Valor inválido.",
    "20000, Valor inválido.",
    "'[2026,12,1]', Valor inválido.",
    "\"2026-12-21T02:00:00Z\", Valor inválido.",
    "\"2026-12-21T02:00:00\", Valor inválido.",
    "true, Valor inválido.",
    "\"2026-02-30\", Valor inválido.",
    "\"22/12/2026\", Valor inválido."
  })
  @DisplayName("CA3: data fora da faixa ou do formato é recusada no campo")
  void dataInvalida(String data, String mensagem) {
    HttpResponse<String> resposta =
        dona.post(LANCAMENTOS, "{\"tipo\":\"RECEITA\",\"valor\":1,\"data\":%s}".formatted(data));

    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(400);
    assertThat(json(resposta).get("erros").get("data").asString()).isEqualTo(mensagem);
    assertThat(gravados()).isZero();
  }

  @ParameterizedTest
  @CsvSource(
      delimiter = '|',
      value = {
        "''                 | Informe a data.",
        ",\"data\":null      | Informe a data.",
        ",\"data\":\"\"        | Valor inválido."
      })
  @DisplayName("Editar exige a data: sem ela nada muda, em vez de o lançamento ir para hoje")
  void edicaoExigeData(String campo, String mensagem) {
    long id = criarId("RECEITA", "1.00", "2026-11-05");

    HttpResponse<String> resposta =
        editar(dona, id, "{\"tipo\":\"RECEITA\",\"valor\":2%s}".formatted(campo));

    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(400);
    assertThat(json(resposta).get("erros").get("data").asString()).isEqualTo(mensagem);
    JsonNode gravado = json(dona.get(LANCAMENTOS + "/" + id));
    assertThat(gravado.get("data").asString()).isEqualTo("2026-11-05");
    assertThat(gravado.get("valor").decimalValue()).isEqualByComparingTo("1.00");
  }
}
