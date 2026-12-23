package dev.prumo.financas;

import static org.assertj.core.api.Assertions.assertThat;

import dev.prumo.conta.TestBrowser;
import java.net.http.HttpResponse;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import tools.jackson.databind.JsonNode;

@ExtendWith(OutputCaptureExtension.class)
class EdicaoEDonoTests extends TesteDeFinancas {

  @Test
  @DisplayName("CA8: ao editar, lançamento e saldos refletem a mudança, até de tipo e de mês")
  void editarReflete() {
    criar(dona, "RECEITA", "100.00", "2026-12-01");
    long id = criarId("GASTO", "30.00", "2026-12-05");

    JsonNode outroMes = json(editar(dona, id, corpo("GASTO", "40.00", "2026-11-05")));
    assertThat(outroMes.get("totais").get("mes").asString()).isEqualTo("2026-11");
    assertTotais(outroMes.get("totais"), "60", "0", "40");

    JsonNode virouReceita = json(editar(dona, id, corpo("RECEITA", "40.00", "2026-11-05")));
    assertThat(virouReceita.get("lancamento").get("categoria").isNull()).isTrue();
    assertTotais(virouReceita.get("totais"), "140", "0", "0");
    assertThat(json(dona.get(LANCAMENTOS + "/" + id))).isEqualTo(virouReceita.get("lancamento"));
  }

  @Test
  @DisplayName("CA8: ao excluir, o lançamento some e os saldos voltam")
  void excluirReflete() {
    criar(dona, "RECEITA", "100.00", "2026-12-01");
    criar(dona, "GASTO", "5.00", "2026-11-01");
    long id = criarId("GASTO", "30.00", "2026-11-05");

    HttpResponse<String> resposta = excluir(dona, id);

    assertThat(resposta.statusCode()).isEqualTo(200);
    assertThat(json(resposta).get("mes").asString()).isEqualTo("2026-11");
    assertTotais(json(resposta), "95", "0", "5");
    assertThat(dona.get(LANCAMENTOS + "/" + id).statusCode()).isEqualTo(404);
  }

  @Test
  @DisplayName("CA9: ler, editar ou excluir o lançamento de outro dono é 404, igual ao inexistente")
  void outroDono() {
    TestBrowser outra = entrar("outra@example.com");
    long alheio = criar(outra, "GASTO", "30.00", null).get("lancamento").get("id").asLong();
    long inexistente = alheio + 1000;
    String novo = corpo("RECEITA", "1.00", "2026-12-22");

    assertIguais(dona.get(LANCAMENTOS + "/" + alheio), dona.get(LANCAMENTOS + "/" + inexistente));
    assertIguais(editar(dona, alheio, novo), editar(dona, inexistente, novo));
    assertIguais(excluir(dona, alheio), excluir(dona, inexistente));
    assertThat(json(outra.get(LANCAMENTOS + "/" + alheio)).get("valor").decimalValue())
        .isEqualByComparingTo("30.00");
    assertThat(gravados()).isOne();
  }

  @Test
  @DisplayName("CA9: o dono vem da sessão: listas e totais não misturam, e o pedido não escolhe")
  void donoVemDaSessao() {
    TestBrowser outra = entrar("outra@example.com");
    criar(outra, "RECEITA", "999.00", null);
    long idDaOutra =
        jdbc.sql("select id from usuario where email = 'outra@example.com'")
            .query(Long.class)
            .single();

    HttpResponse<String> resposta =
        dona.post(
            LANCAMENTOS,
            "{\"tipo\":\"RECEITA\",\"valor\":1,\"usuarioId\":%d}".formatted(idDaOutra));

    assertTotais(json(resposta).get("totais"), "1", "0", "0");
    assertThat(idsListados(dona, "mes=2026-12"))
        .containsExactly(json(resposta).get("lancamento").get("id").asLong());
    assertThat(idsListados(outra, "mes=2026-12")).hasSize(1);
  }

  @Test
  @DisplayName("Recusas não escrevem valor nem descrição no log")
  void logSemDados(CapturedOutput log) {
    String modelo = "{\"tipo\":\"RESGATE\",\"valor\":%s,\"descricao\":\"%s\"}";

    dona.post(LANCAMENTOS, modelo.formatted("7777.77", "marca-ficticia-um"));
    dona.post(LANCAMENTOS, modelo.formatted("8888.888", "marca-ficticia-dois"));
    dona.post(LANCAMENTOS, modelo.formatted("\"9999abc\"", "marca-ficticia-tres"));

    assertThat(log).doesNotContain("marca-ficticia", "7777.77", "8888.888", "9999abc");
  }

  private static void assertIguais(HttpResponse<String> alheio, HttpResponse<String> inexistente) {
    assertThat(alheio.statusCode()).isEqualTo(404);
    assertThat(inexistente.statusCode()).isEqualTo(404);
    assertThat(json(alheio).get("instance").asString()).startsWith(LANCAMENTOS + "/");
    assertThat(semInstancia(alheio)).isEqualTo(semInstancia(inexistente));
    assertThat(json(alheio).get("detail").asString()).isEqualTo("Lançamento não encontrado.");
  }

  /** A instância repete o caminho pedido; é a única parte que difere. */
  private static String semInstancia(HttpResponse<String> resposta) {
    return resposta.body().replaceAll("\"instance\":\"[^\"]*\"", "");
  }
}
