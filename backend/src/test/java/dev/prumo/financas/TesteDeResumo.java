package dev.prumo.financas;

import static org.assertj.core.api.Assertions.assertThat;

import dev.prumo.conta.TestBrowser;
import java.net.http.HttpResponse;
import java.util.ArrayList;
import java.util.List;
import tools.jackson.databind.JsonNode;

/** Apoio dos testes do resumo do mês. */
abstract class TesteDeResumo extends TesteDeFinancas {

  static final String RESUMO = "/api/financas/resumo";

  JsonNode resumo(TestBrowser browser, String consulta) {
    HttpResponse<String> resposta = browser.get(RESUMO + consulta);
    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(200);
    return json(resposta);
  }

  JsonNode resumo(String mes) {
    return resumo(dona, "?mes=" + mes);
  }

  /** Lança um gasto na categoria informada, e não só em Mercado. */
  long gastar(String valor, String categoria, String data) {
    HttpResponse<String> resposta =
        dona.post(
            LANCAMENTOS,
            """
            {"tipo":"GASTO","valor":%s,"categoriaId":%d,"data":"%s"}
            """
                .formatted(valor, categoria(categoria), data));
    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(201);
    return json(resposta).get("lancamento").get("id").asLong();
  }

  static void assertValores(
      JsonNode resumo, String saldo, String saldoInvestido, String investidoNoMes, String gasto) {
    assertTotais(resumo, saldo, saldoInvestido, gasto);
    assertThat(resumo.get("investidoNoMes").decimalValue()).isEqualByComparingTo(investidoNoMes);
  }

  static List<Long> ids(JsonNode lancamentos) {
    List<Long> ids = new ArrayList<>();
    lancamentos.forEach(item -> ids.add(item.get("id").asLong()));
    return ids;
  }
}
