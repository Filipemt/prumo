package dev.prumo.treino;

import static org.assertj.core.api.Assertions.assertThat;

import dev.prumo.conta.TestBrowser;
import java.net.http.HttpResponse;
import java.time.LocalDate;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

/** O dia do treino segue o fuso de quem acessa, no cabeçalho X-Fuso; sem ele, vale São Paulo. */
class FusoDoDiaTests extends TesteDeSessao {

  private static final String FUSO = "X-Fuso";
  private static final String NOVA_YORK = "America/New_York";

  /** 00h30 do dia 30 em São Paulo, 22h30 do dia 29 em Nova York. */
  private static final String SP_JA_NO_30 = "2026-12-30T03:30:00Z";

  /** 17h do dia 29 em São Paulo, 05h do dia 30 em Tóquio. */
  private static final String SP_AINDA_NO_29 = "2026-12-29T20:00:00Z";

  private String diaVisto(String... cabecalhos) {
    HttpResponse<String> resposta = dona.get(HOJE, cabecalhos);
    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(200);
    return json(resposta).get("dia").asString();
  }

  private HttpResponse<String> iniciarNoFuso(TestBrowser browser, long ficha, String fuso) {
    browser.get("/api/auth/me");
    return browser.send(
        "POST",
        SESSOES,
        "{\"fichaId\":" + ficha + "}",
        "X-XSRF-TOKEN",
        browser.cookie("XSRF-TOKEN"),
        FUSO,
        fuso);
  }

  @Test
  @DisplayName("fuso atrás de São Paulo: ainda é o dia 29 quando em São Paulo já é o 30")
  void fusoAtrasDeSaoPaulo() {
    relogio.acertar(SP_JA_NO_30);

    assertThat(diaVisto(FUSO, NOVA_YORK)).isEqualTo("2026-12-29");
    assertThat(diaVisto()).isEqualTo("2026-12-30");
  }

  @Test
  @DisplayName("fuso à frente de São Paulo: já é o dia 30 quando em São Paulo ainda é o 29")
  void fusoAFrenteDeSaoPaulo() {
    relogio.acertar(SP_AINDA_NO_29);

    assertThat(diaVisto(FUSO, "Asia/Tokyo")).isEqualTo("2026-12-30");
    assertThat(diaVisto()).isEqualTo("2026-12-29");
  }

  @ParameterizedTest
  @ValueSource(strings = {"", "Marte/Olimpo", "+09:00"})
  @DisplayName("fuso ausente, vazio ou inválido vale São Paulo, sem recusar o pedido")
  void fusoInvalido(String fuso) {
    relogio.acertar(SP_JA_NO_30);

    assertThat(diaVisto(FUSO, fuso)).isEqualTo("2026-12-30");
  }

  @Test
  @DisplayName("a ficha de hoje é a do dia da semana de quem pede")
  void fichaDoDiaDeQuemPede() {
    long terca = criar("Treino A", supino());
    escolher(dona, "TERCA", terca);
    // 29/12/2026 é terça; às 22h30 dela em Nova York, em São Paulo já é quarta.
    relogio.acertar(SP_JA_NO_30);

    HttpResponse<String> nova = dona.get(HOJE, FUSO, NOVA_YORK);

    assertThat(json(nova).get("ficha").isNull()).isFalse();
    assertThat(json(nova).get("ficha").get("id").asLong()).isEqualTo(terca);
    assertThat(ler(dona, HOJE).get("ficha").isNull()).isTrue();
  }

  @Test
  @DisplayName("o treino iniciado grava o dia de quem pede, e só nele está em andamento")
  void treinoGravaODiaDeQuemPede() {
    long ficha = criar("Treino A", supino());
    relogio.acertar(SP_JA_NO_30);

    HttpResponse<String> iniciado = iniciarNoFuso(dona, ficha, NOVA_YORK);

    assertThat(iniciado.statusCode()).as(iniciado.body()).isEqualTo(201);
    long id = json(iniciado).get("id").asLong();
    assertThat(
            jdbc.sql("select dia from sessao_treino where id = ?")
                .param(id)
                .query(LocalDate.class)
                .single())
        .isEqualTo(LocalDate.parse("2026-12-29"));
    assertThat(json(dona.get(HOJE, FUSO, NOVA_YORK)).get("treinos")).hasSize(1);
    assertThat(ler(dona, HOJE).get("treinos")).isEmpty();
  }
}
