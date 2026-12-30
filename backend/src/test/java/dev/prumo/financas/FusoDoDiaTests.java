package dev.prumo.financas;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.http.HttpResponse;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import tools.jackson.databind.JsonNode;

/** O dia segue o fuso de quem acessa, no cabeçalho X-Fuso; sem ele, vale São Paulo. */
class FusoDoDiaTests extends TesteDeAjuste {

  private static final String FUSO = "X-Fuso";
  private static final String NOVA_YORK = "America/New_York";

  /** 00h30 do dia 30 em São Paulo, 22h30 do dia 29 em Nova York. */
  private static final String SP_JA_NO_30 = "2026-12-30T03:30:00Z";

  /** 17h do dia 29 em São Paulo, 05h do dia 30 em Tóquio. */
  private static final String SP_AINDA_NO_29 = "2026-12-29T20:00:00Z";

  /** 00h30 de 1º de janeiro em São Paulo, 22h30 de 31 de dezembro em Nova York. */
  private static final String SP_JA_NO_ANO_NOVO = "2027-01-01T03:30:00Z";

  private JsonNode resumoNoFuso(String... cabecalhos) {
    HttpResponse<String> resposta = dona.get(RESUMO, cabecalhos);
    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(200);
    return json(resposta);
  }

  private HttpResponse<String> postar(String caminho, String corpo, String fuso) {
    dona.get("/api/auth/me");
    return dona.send("POST", caminho, corpo, "X-XSRF-TOKEN", dona.cookie("XSRF-TOKEN"), FUSO, fuso);
  }

  @Test
  @DisplayName("fuso atrás de São Paulo: o resumo mostra o dia 29 quando em São Paulo já é o 30")
  void resumoAtrasDeSaoPaulo() {
    relogio.acertar(SP_JA_NO_30);

    assertThat(resumoNoFuso(FUSO, NOVA_YORK).get("hoje").get("data").asString())
        .isEqualTo("2026-12-29");
    assertThat(resumoNoFuso().get("hoje").get("data").asString()).isEqualTo("2026-12-30");
  }

  @Test
  @DisplayName("fuso à frente de São Paulo: o resumo mostra o dia 30 quando em São Paulo é o 29")
  void resumoAFrenteDeSaoPaulo() {
    relogio.acertar(SP_AINDA_NO_29);

    assertThat(resumoNoFuso(FUSO, "Asia/Tokyo").get("hoje").get("data").asString())
        .isEqualTo("2026-12-30");
    assertThat(resumoNoFuso().get("hoje").get("data").asString()).isEqualTo("2026-12-29");
  }

  @ParameterizedTest
  @ValueSource(strings = {"", "Marte/Olimpo", "+09:00"})
  @DisplayName("fuso ausente, vazio ou inválido vale São Paulo, sem recusar o pedido")
  void fusoInvalido(String fuso) {
    relogio.acertar(SP_JA_NO_30);

    assertThat(resumoNoFuso(FUSO, fuso).get("hoje").get("data").asString()).isEqualTo("2026-12-30");
  }

  @Test
  @DisplayName("o mês atual vira no fuso de quem pede")
  void mesAtualNoFuso() {
    relogio.acertar(SP_JA_NO_ANO_NOVO);

    assertThat(resumoNoFuso(FUSO, NOVA_YORK).get("mesAtual").asString()).isEqualTo("2026-12");
    assertThat(resumoNoFuso().get("mesAtual").asString()).isEqualTo("2027-01");
  }

  @Test
  @DisplayName("sem data, o lançamento leva o dia de quem pede, e o dia seguinte a ele é recusado")
  void lancamentoNoDiaDeQuemPede() {
    relogio.acertar(SP_JA_NO_30);

    HttpResponse<String> semData = postar(LANCAMENTOS, corpo("RECEITA", "5", null), NOVA_YORK);
    HttpResponse<String> doDia30 =
        postar(LANCAMENTOS, corpo("RECEITA", "6", "2026-12-30"), NOVA_YORK);
    HttpResponse<String> doDia30EmSaoPaulo =
        dona.post(LANCAMENTOS, corpo("RECEITA", "7", "2026-12-30"));

    assertThat(semData.statusCode()).as(semData.body()).isEqualTo(201);
    assertThat(json(semData).get("lancamento").get("data").asString()).isEqualTo("2026-12-29");
    assertThat(doDia30.statusCode()).isEqualTo(400);
    assertThat(json(doDia30).get("erros").get("data").asString())
        .isEqualTo("A data não pode ser futura.");
    assertThat(doDia30EmSaoPaulo.statusCode()).isEqualTo(201);
  }

  @Test
  @DisplayName("o ajuste leva a data do dia de quem pede")
  void ajusteNoDiaDeQuemPede() {
    relogio.acertar(SP_JA_NO_30);

    HttpResponse<String> ajuste =
        postar(AJUSTES, "{\"tipo\":\"%s\",\"valorReal\":10.00}".formatted(SALDO), NOVA_YORK);

    assertThat(ajuste.statusCode()).as(ajuste.body()).isEqualTo(201);
    assertThat(json(ajuste).get("lancamento").get("data").asString()).isEqualTo("2026-12-29");
  }

  @Test
  @DisplayName("editar vale a data do dia de quem pede: o dia 29 passa e o dia 30 é futuro")
  void edicaoNoDiaDeQuemPede() {
    relogio.acertar(SP_JA_NO_30);
    long id =
        json(postar(LANCAMENTOS, corpo("RECEITA", "5", "2026-12-28"), NOVA_YORK))
            .get("lancamento")
            .get("id")
            .asLong();

    HttpResponse<String> doDia29 = editarNoFuso(id, corpo("RECEITA", "5", "2026-12-29"));
    HttpResponse<String> doDia30 = editarNoFuso(id, corpo("RECEITA", "5", "2026-12-30"));

    assertThat(doDia29.statusCode()).as(doDia29.body()).isEqualTo(200);
    assertThat(doDia30.statusCode()).isEqualTo(400);
    assertThat(json(doDia30).get("erros").get("data").asString())
        .isEqualTo("A data não pode ser futura.");
  }

  private HttpResponse<String> editarNoFuso(long id, String corpo) {
    dona.get("/api/auth/me");
    return dona.send(
        "PUT",
        LANCAMENTOS + "/" + id,
        corpo,
        "X-XSRF-TOKEN",
        dona.cookie("XSRF-TOKEN"),
        FUSO,
        NOVA_YORK);
  }
}
