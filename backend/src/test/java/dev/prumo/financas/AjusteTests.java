package dev.prumo.financas;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.http.HttpResponse;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import tools.jackson.databind.JsonNode;

class AjusteTests extends TesteDeAjuste {

  @Test
  @DisplayName("CA1: com saldo de 950, informo 1000 e é criado um ajuste de +50 com a data de hoje")
  void ajusteDoSaldo() {
    criar(dona, "RECEITA", "950.00", "2026-12-01");

    JsonNode criado = ajustar(SALDO, "1000.00");

    JsonNode ajuste = criado.get("lancamento");
    assertThat(ajuste.get("tipo").asString()).isEqualTo(SALDO);
    assertThat(ajuste.get("valor").decimalValue()).isEqualByComparingTo("50.00");
    assertThat(ajuste.get("data").asString()).isEqualTo("2026-12-22");
    assertThat(ajuste.get("categoria").isNull()).isTrue();
    assertThat(ajuste.get("descricao").asString()).isEmpty();
    assertTotais(criado.get("totais"), "1000.00", "0", "0");
    assertSaldos("1000.00", "0");
  }

  @Test
  @DisplayName("CA1: hoje é o de America/Sao_Paulo, mesmo quando em UTC já é o dia seguinte")
  void dataDeSaoPaulo() {
    relogio.acertar("2027-01-01T02:00:00Z");

    JsonNode ajuste = ajustar(SALDO, "10.00").get("lancamento");

    assertThat(ajuste.get("data").asString()).isEqualTo("2026-12-31");
  }

  @Test
  @DisplayName("CA2: informo o saldo investido real e só ele muda, para mais ou para menos")
  void ajusteDoInvestido() {
    criar(dona, "RECEITA", "900.00", "2026-12-01");
    criar(dona, "INVESTIMENTO", "500.00", "2026-12-02");

    JsonNode rendimento = ajustar(INVESTIDO, "530.25");

    assertThat(rendimento.get("lancamento").get("valor").decimalValue())
        .isEqualByComparingTo("30.25");
    assertTotais(rendimento.get("totais"), "400.00", "530.25", "0");

    JsonNode perda = ajustar(INVESTIDO, "0");

    assertThat(perda.get("lancamento").get("valor").decimalValue()).isEqualByComparingTo("-530.25");
    assertSaldos("400.00", "0");
  }

  @ParameterizedTest
  @CsvSource({"AJUSTE_SALDO,400.00", "AJUSTE_SALDO,400", "AJUSTE_INVESTIDO,500.00"})
  @DisplayName("CA3: valor igual ao atual não cria nada")
  void valorIgual(String tipo, String valorReal) {
    criar(dona, "RECEITA", "900.00", "2026-12-01");
    criar(dona, "INVESTIMENTO", "500.00", "2026-12-02");

    HttpResponse<String> resposta = informar(dona, tipo, valorReal);

    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(200);
    assertThat(json(resposta).get("lancamento").isNull()).isTrue();
    assertTotais(json(resposta).get("totais"), "400.00", "500.00", "0");
    assertThat(gravados()).isEqualTo(2);
  }

  @Test
  @DisplayName("CA3: zero sem nenhum lançamento é igual ao atual")
  void zeroSemLancamentos() {
    assertThat(informar(dona, SALDO, "0").statusCode()).isEqualTo(200);
    assertThat(informar(dona, INVESTIDO, "0E+2147483647").statusCode()).isEqualTo(200);
    assertThat(gravados()).isZero();
  }

  @Test
  @DisplayName("CA7: o saldo da conta aceita valor negativo")
  void saldoNegativo() {
    JsonNode criado = ajustar(SALDO, "-75.10");

    assertThat(criado.get("lancamento").get("valor").decimalValue()).isEqualByComparingTo("-75.10");
    assertSaldos("-75.10", "0");
  }

  @ParameterizedTest
  @CsvSource({"-0.01", "-999999999999.99"})
  @DisplayName("CA7: saldo investido negativo dá erro no campo")
  void investidoNegativo(String valorReal) {
    assertErroNoValor(
        informar(dona, INVESTIDO, valorReal), "O saldo investido não pode ser negativo.");
  }

  @ParameterizedTest
  @CsvSource({
    "1.001",
    "1000000000000",
    "-1000000000000",
    "1e2147483647",
    "-1e2147483647",
    "1e-2147483647",
    "-1e999999999"
  })
  @DisplayName("casas demais ou fora do limite são recusados no campo")
  void foraDoLimite(String valorReal) {
    assertErroNoValor(
        informar(dona, SALDO, valorReal), "Use até 12 dígitos inteiros e 2 casas decimais.");
  }

  @ParameterizedTest
  @CsvSource(
      delimiter = '|',
      value = {
        "{\"tipo\":\"AJUSTE_SALDO\"} | valorReal | Informe o valor.",
        "{\"tipo\":\"AJUSTE_SALDO\",\"valorReal\":null} | valorReal | Informe o valor.",
        "{\"tipo\":\"AJUSTE_SALDO\",\"valorReal\":\"10\"} | valorReal | Valor inválido.",
        "{\"valorReal\":10} | tipo | Informe o tipo.",
        "{\"tipo\":\"GASTO\",\"valorReal\":10} | tipo | Valor inválido.",
        "{\"tipo\":\"OUTRO\",\"valorReal\":10} | tipo | Valor inválido.",
        "{\"tipo\":0,\"valorReal\":10} | tipo | Valor inválido."
      })
  @DisplayName("pedido inválido é recusado no campo, sem gravar")
  void pedidoInvalido(String corpo, String campo, String mensagem) {
    HttpResponse<String> resposta = dona.post(AJUSTES, corpo);

    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(400);
    assertThat(json(resposta).get("erros").get(campo).asString()).isEqualTo(mensagem);
    assertThat(gravados()).isZero();
  }

  @Test
  @DisplayName("os limites do valor são aceitos")
  void limites() {
    ajustar(SALDO, "999999999999.99");

    assertSaldos("999999999999.99", "0");
  }

  @Test
  @DisplayName("diferença que não cabe em um lançamento é recusada no campo, sem 500")
  void diferencaGrandeDemais() {
    ajustar(SALDO, "-999999999999.99");

    HttpResponse<String> resposta = informar(dona, SALDO, "0.01");

    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(400);
    assertThat(json(resposta).get("erros").get("valorReal").asString())
        .isEqualTo("A diferença para o valor atual passa do limite de um lançamento.");
    assertThat(gravados()).isOne();
    assertThat(informar(dona, SALDO, "0").statusCode()).isEqualTo(201);
  }

  private void assertErroNoValor(HttpResponse<String> resposta, String mensagem) {
    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(400);
    assertThat(json(resposta).get("erros").get("valorReal").asString()).isEqualTo(mensagem);
    assertThat(gravados()).isZero();
  }
}
