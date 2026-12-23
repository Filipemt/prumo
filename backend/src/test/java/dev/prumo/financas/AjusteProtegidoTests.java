package dev.prumo.financas;

import static org.assertj.core.api.Assertions.assertThat;

import dev.prumo.conta.TestBrowser;
import java.net.http.HttpResponse;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

class AjusteProtegidoTests extends TesteDeAjuste {

  @ParameterizedTest
  @ValueSource(strings = {SALDO, INVESTIDO})
  @DisplayName("CA6: editar um ajuste é recusado, e nada muda")
  void naoEdita(String tipo) {
    long id = ajusteId(tipo, "90.00");
    String antes = dona.get(LANCAMENTOS + "/" + id).body();

    HttpResponse<String> resposta = editar(dona, id, corpo("RECEITA", "1.00", "2026-12-01"));

    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(409);
    assertThat(json(resposta).get("detail").asString())
        .isEqualTo("Ajuste não pode ser editado. Exclua e faça outro.");
    assertThat(dona.get(LANCAMENTOS + "/" + id).body()).isEqualTo(antes);
  }

  @ParameterizedTest
  @ValueSource(strings = {SALDO, INVESTIDO})
  @DisplayName("o ajuste não é criado nem produzido pelas rotas de lançamento")
  void foraDasRotasDeLancamento(String tipo) {
    long gasto = criarId("GASTO", "10.00", "2026-12-01");

    assertErroNoTipo(dona.post(LANCAMENTOS, corpo(tipo, "5.00", "2026-12-01")));
    assertErroNoTipo(editar(dona, gasto, corpo(tipo, "5.00", "2026-12-01")));

    assertThat(gravados()).isOne();
    assertThat(json(dona.get(LANCAMENTOS + "/" + gasto)).get("tipo").asString()).isEqualTo("GASTO");
  }

  @Test
  @DisplayName("CA6: excluir um ajuste recalcula os saldos")
  void excluirRecalcula() {
    criar(dona, "RECEITA", "950.00", "2026-12-01");
    long saldo = ajusteId(SALDO, "1000.00");
    long investido = ajusteId(INVESTIDO, "70.00");

    assertTotais(json(excluir(dona, saldo)), "950.00", "70.00", "0");
    assertTotais(json(excluir(dona, investido)), "950.00", "0", "0");
    assertSaldos("950.00", "0");
  }

  @Test
  @DisplayName("excluir um ajuste que sustenta um resgate é recusado")
  void ajusteQueSustentaResgate() {
    long rendimento = ajusteId(INVESTIDO, "100.00");
    criar(dona, "RESGATE", "60.00", "2026-12-22");

    HttpResponse<String> resposta = excluir(dona, rendimento);

    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(409);
    assertThat(json(resposta).get("detail").asString())
        .isEqualTo("O saldo investido ficaria negativo em 22/12/2026.");
    assertSaldos("60.00", "40.00");
  }

  @Test
  @DisplayName(
      "lançamento retroativo que deixaria um dia negativo é recusado mesmo com ajuste depois")
  void retroativoAntesDoAjuste() {
    ajusteId(INVESTIDO, "100.00");

    HttpResponse<String> resposta = dona.post(LANCAMENTOS, corpo("RESGATE", "1.00", "2026-12-21"));

    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(409);
    assertSaldos("0", "100.00");
  }

  @Test
  @DisplayName("perda retroativa: excluir o investimento que sustenta a perda é recusado")
  void investimentoQueSustentaPerda() {
    long investimento = criarId("INVESTIMENTO", "100.00", "2026-12-01");
    ajustar(INVESTIDO, "20.00");

    HttpResponse<String> resposta = excluir(dona, investimento);

    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(409);
    assertThat(json(resposta).get("detail").asString())
        .isEqualTo("O saldo investido ficaria negativo em 22/12/2026.");
    assertSaldos("-100.00", "20.00");
  }

  @Test
  @DisplayName("CA8: excluir o ajuste de outro dono responde 404, igual ao inexistente")
  void deOutroDono() {
    long id = ajusteId(SALDO, "10.00");
    TestBrowser outra = entrar("outra@example.com");

    HttpResponse<String> alheio = excluir(outra, id);
    HttpResponse<String> inexistente = excluir(outra, id + 1000);

    assertThat(alheio.statusCode()).isEqualTo(404);
    assertThat(json(alheio).get("detail").asString())
        .isEqualTo(json(inexistente).get("detail").asString());
    assertThat(editar(outra, id, corpo("RECEITA", "1.00", "2026-12-01")).statusCode())
        .isEqualTo(404);
    assertThat(outra.get(LANCAMENTOS + "/" + id).statusCode()).isEqualTo(404);
    assertThat(gravados()).isOne();
  }

  @Test
  @DisplayName("o ajuste usa o saldo do dono da sessão e ignora dono no pedido")
  void donoDaSessao() {
    ajustar(SALDO, "500.00");
    TestBrowser outra = entrar("outra@example.com");

    HttpResponse<String> resposta =
        outra.post(
            AJUSTES,
            "{\"tipo\":\"AJUSTE_SALDO\",\"valorReal\":80,\"usuarioId\":%d,\"data\":\"2020-01-01\"}"
                .formatted(jdbc.sql("select min(id) from usuario").query(Long.class).single()));

    assertThat(json(resposta).get("lancamento").get("valor").decimalValue())
        .isEqualByComparingTo("80.00");
    assertThat(json(resposta).get("lancamento").get("data").asString()).isEqualTo("2026-12-22");
    assertSaldos("500.00", "0");
  }

  @Test
  @DisplayName("sem sessão responde 401, e sem CSRF responde 403")
  void sessaoECsrf() {
    String corpo = "{\"tipo\":\"AJUSTE_SALDO\",\"valorReal\":10}";

    assertThat(new TestBrowser(port).post(AJUSTES, corpo).statusCode()).isEqualTo(401);
    assertThat(dona.send("POST", AJUSTES, corpo).statusCode()).isEqualTo(403);
    assertThat(gravados()).isZero();
  }

  private void assertErroNoTipo(HttpResponse<String> resposta) {
    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(400);
    assertThat(json(resposta).get("erros").get("tipo").asString()).isEqualTo("Valor inválido.");
  }
}
