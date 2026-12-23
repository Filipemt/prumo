package dev.prumo.financas;

import static org.assertj.core.api.Assertions.assertThat;

import dev.prumo.conta.TestBrowser;
import java.net.http.HttpResponse;
import tools.jackson.databind.JsonNode;

/** Apoio dos testes do ajuste. */
abstract class TesteDeAjuste extends TesteDeResumo {

  static final String AJUSTES = "/api/financas/ajustes";
  static final String SALDO = "AJUSTE_SALDO";
  static final String INVESTIDO = "AJUSTE_INVESTIDO";

  HttpResponse<String> informar(TestBrowser browser, String tipo, String valorReal) {
    return browser.post(AJUSTES, "{\"tipo\":\"%s\",\"valorReal\":%s}".formatted(tipo, valorReal));
  }

  /** Cria o ajuste, exigindo 201, e devolve {lancamento, totais}. */
  JsonNode ajustar(String tipo, String valorReal) {
    HttpResponse<String> resposta = informar(dona, tipo, valorReal);
    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(201);
    return json(resposta);
  }

  long ajusteId(String tipo, String valorReal) {
    return ajustar(tipo, valorReal).get("lancamento").get("id").asLong();
  }

  /** O saldo e o saldo investido de agora, como o resumo os mostra. */
  void assertSaldos(String saldo, String investido) {
    JsonNode agora = resumo(dona, "");
    assertThat(agora.get("saldo").decimalValue()).isEqualByComparingTo(saldo);
    assertThat(agora.get("saldoInvestido").decimalValue()).isEqualByComparingTo(investido);
  }
}
