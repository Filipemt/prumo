package dev.prumo.financas;

import static org.assertj.core.api.Assertions.assertThat;

import dev.prumo.conta.TestBrowser;
import java.net.http.HttpResponse;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;
import java.util.stream.IntStream;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;
import tools.jackson.databind.JsonNode;

/** CA12 e CA13: a chave do pedido impede que repetir um lançamento novo o grave duas vezes. */
class IdempotenciaTests extends TesteDeFinancas {

  private static final String JA_GRAVADO =
      "Este lançamento já tinha sido gravado, e a mudança não foi salva. "
          + "Para mudar, feche e edite o lançamento gravado.";

  private final String chave = UUID.randomUUID().toString();

  private HttpResponse<String> enviar(TestBrowser browser, String chaveDoPedido, String corpo) {
    browser.get("/api/auth/me");
    return browser.send(
        "POST",
        LANCAMENTOS,
        corpo,
        "X-XSRF-TOKEN",
        browser.cookie("XSRF-TOKEN"),
        "Idempotency-Key",
        chaveDoPedido);
  }

  private String gasto(String valor) {
    return corpo("GASTO", valor, "2026-12-10");
  }

  @Test
  @DisplayName("CA12: repetir o pedido devolve o mesmo lançamento, com os totais de agora")
  void repetir() {
    HttpResponse<String> primeira = enviar(dona, chave, gasto("45.90"));
    criar(dona, "GASTO", "4.10", "2026-12-11");

    HttpResponse<String> segunda = enviar(dona, chave, gasto("45.90"));

    assertThat(primeira.statusCode()).isEqualTo(201);
    assertThat(segunda.statusCode()).as(segunda.body()).isEqualTo(200);
    assertThat(json(segunda).get("lancamento")).isEqualTo(json(primeira).get("lancamento"));
    assertTotais(json(segunda).get("totais"), "-50.00", "0", "50.00");
    assertThat(gravados()).isEqualTo(2);
  }

  @Test
  @DisplayName("CA12: o conteúdo é comparado depois de normalizado")
  void conteudoNormalizado() {
    String mercado = Long.toString(categoria("Mercado"));
    String modelo =
        "{\"tipo\":\"GASTO\",\"valor\":%s,\"categoriaId\":" + mercado + ",\"descricao\":\"%s\"%s}";
    enviar(dona, chave, modelo.formatted("10", "feira", ""));

    HttpResponse<String> segunda =
        enviar(dona, chave, modelo.formatted("10.00", "  feira  ", ",\"data\":\"2026-12-22\""));

    assertThat(segunda.statusCode()).as(segunda.body()).isEqualTo(200);
    assertThat(gravados()).isOne();
  }

  @Test
  @DisplayName("CA12: gravado com 10.00, repetir com 10 é o mesmo conteúdo")
  void valorSemCasas() {
    enviar(dona, chave, gasto("10.00"));

    HttpResponse<String> segunda = enviar(dona, chave, gasto("10"));

    assertThat(segunda.statusCode()).as(segunda.body()).isEqualTo(200);
    assertThat(gravados()).isOne();
  }

  @ParameterizedTest
  @CsvSource({
    "RECEITA, 45.90, 2026-12-10, item fictício",
    "GASTO, 45.91, 2026-12-10, item fictício",
    "GASTO, 45.90, 2026-12-09, item fictício",
    "GASTO, 45.90, 2026-12-10, outra descrição",
  })
  @DisplayName("CA13: mesma chave com outro conteúdo é recusada, e nada muda")
  void outroConteudo(String tipo, String valor, String data, String descricao) {
    JsonNode gravado = json(enviar(dona, chave, gasto("45.90"))).get("lancamento");

    HttpResponse<String> resposta =
        enviar(dona, chave, corpo(tipo, valor, data).replace("item fictício", descricao));

    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(409);
    assertThat(json(resposta).get("detail").asString()).isEqualTo(JA_GRAVADO);
    assertThat(json(resposta).get("codigo").asString()).isEqualTo("LANCAMENTO_JA_GRAVADO");
    assertThat(gravados()).isOne();
    assertThat(json(dona.get(LANCAMENTOS + "/" + gravado.get("id").asLong()))).isEqualTo(gravado);
  }

  @Test
  @DisplayName("CA13: mudar só a categoria também é outro conteúdo")
  void outraCategoria() {
    enviar(dona, chave, gasto("45.90"));
    String outro =
        gasto("45.90")
            .replace(
                "\"categoriaId\":" + categoria("Mercado"), "\"categoriaId\":" + categoria("Lazer"));

    assertThat(enviar(dona, chave, outro).statusCode()).isEqualTo(409);
    assertThat(gravados()).isOne();
  }

  @Test
  @DisplayName("editado entre as tentativas: vale o que está gravado agora")
  void editadoEntreAsTentativas() {
    long id = json(enviar(dona, chave, gasto("45.90"))).get("lancamento").get("id").asLong();
    assertThat(editar(dona, id, gasto("50.00")).statusCode()).isEqualTo(200);

    assertThat(enviar(dona, chave, gasto("45.90")).statusCode()).isEqualTo(409);
    HttpResponse<String> igualAoAtual = enviar(dona, chave, gasto("50.00"));

    assertThat(igualAoAtual.statusCode()).isEqualTo(200);
    assertThat(json(igualAoAtual).get("lancamento").get("id").asLong()).isEqualTo(id);
    assertThat(gravados()).isOne();
  }

  @Test
  @DisplayName("excluído entre as tentativas: a chave sai com ele, e repetir grava de novo")
  void excluidoEntreAsTentativas() {
    long id = json(enviar(dona, chave, gasto("45.90"))).get("lancamento").get("id").asLong();
    assertThat(excluir(dona, id).statusCode()).isEqualTo(200);

    HttpResponse<String> resposta = enviar(dona, chave, gasto("45.90"));

    assertThat(resposta.statusCode()).isEqualTo(201);
    assertThat(json(resposta).get("lancamento").get("id").asLong()).isNotEqualTo(id);
    assertThat(gravados()).isOne();
  }

  @Test
  @DisplayName("pedidos simultâneos com a mesma chave geram um lançamento")
  void simultaneos() {
    List<TestBrowser> abas =
        IntStream.range(0, 4).mapToObj(i -> entrar("dona@example.com")).toList();
    String corpo = gasto("45.90");
    atrasarCommit();

    List<Integer> status =
        abas.stream()
            .map(aba -> CompletableFuture.supplyAsync(() -> enviar(aba, chave, corpo)))
            .toList()
            .stream()
            .map(resposta -> resposta.join().statusCode())
            .sorted()
            .toList();

    assertThat(status).containsExactly(200, 200, 200, 201);
    assertThat(gravados()).isOne();
  }

  @Test
  @DisplayName("a chave de uma pessoa não revela nem afeta o lançamento de outra")
  void doisDonos() {
    TestBrowser outra = entrar("outra@example.com");
    JsonNode daDona = json(enviar(dona, chave, gasto("45.90"))).get("lancamento");

    HttpResponse<String> resposta = enviar(outra, chave, gasto("7.00"));

    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(201);
    assertThat(json(resposta).get("lancamento").get("id")).isNotEqualTo(daDona.get("id"));
    assertTotais(json(resposta).get("totais"), "-7.00", "0", "7.00");
    assertThat(gravados()).isEqualTo(2);
    assertThat(json(dona.get(LANCAMENTOS + "/" + daDona.get("id").asLong()))).isEqualTo(daDona);
  }

  @Test
  @DisplayName("outra chave ou nenhuma chave grava outro lançamento, como antes")
  void semRepeticao() {
    enviar(dona, chave, gasto("45.90"));

    assertThat(enviar(dona, UUID.randomUUID().toString(), gasto("45.90")).statusCode())
        .isEqualTo(201);
    assertThat(dona.post(LANCAMENTOS, gasto("45.90")).statusCode()).isEqualTo(201);
    assertThat(dona.post(LANCAMENTOS, gasto("45.90")).statusCode()).isEqualTo(201);
    assertThat(gravados()).isEqualTo(4);
  }

  @ParameterizedTest
  @ValueSource(strings = {"", "abc", "1-1-1-1-1", "123e4567-e89b-12d3-a456-4266141740000"})
  @DisplayName("chave inválida responde 400 e nada é gravado")
  void chaveInvalida(String invalida) {
    HttpResponse<String> resposta = enviar(dona, invalida, gasto("45.90"));

    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(400);
    assertThat(json(resposta).get("erros").get("Idempotency-Key").asString())
        .isEqualTo("Valor inválido.");
    assertThat(gravados()).isZero();
  }

  @Test
  @DisplayName("um pedido recusado não gasta a chave")
  void recusadoNaoGastaAChave() {
    assertThat(enviar(dona, chave, corpo("RESGATE", "10", "2026-12-10")).statusCode())
        .isEqualTo(409);

    assertThat(enviar(dona, chave, gasto("45.90")).statusCode()).isEqualTo(201);
  }

  @Test
  @DisplayName("o banco recusa a mesma chave duas vezes para o mesmo dono")
  void restricaoNoBanco() {
    enviar(dona, chave, gasto("45.90"));

    org.assertj.core.api.Assertions.assertThatThrownBy(() ->
            jdbc.sql(
                    """
                    insert into lancamento (usuario_id, tipo, valor, data, chave)
                    select usuario_id, 'RECEITA', 1, data, chave from lancamento
                    """)
                .update())
        .isInstanceOf(org.springframework.dao.DuplicateKeyException.class);
  }
}
