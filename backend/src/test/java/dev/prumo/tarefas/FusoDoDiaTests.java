package dev.prumo.tarefas;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.http.HttpResponse;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

/** O dia segue o fuso de quem acessa, no cabeçalho X-Fuso; sem ele, vale São Paulo. */
class FusoDoDiaTests extends TesteDeTarefas {

  private static final String FUSO = "X-Fuso";
  private static final String NOVA_YORK = "America/New_York";

  /** 00h30 do dia 30 em São Paulo, 22h30 do dia 29 em Nova York. */
  private static final String SP_JA_NO_30 = "2026-12-30T03:30:00Z";

  /** 17h do dia 29 em São Paulo, 05h do dia 30 em Tóquio. */
  private static final String SP_AINDA_NO_29 = "2026-12-29T20:00:00Z";

  private String diaVisto(String... cabecalhos) {
    HttpResponse<String> resposta = dona.get(TAREFAS, cabecalhos);
    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(200);
    return json(resposta).get("dia").asString();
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
  @DisplayName("marcar vale para o dia de quem pede, e a conclusão grava esse dia")
  void concluirNoDiaDeQuemPede() {
    long id = diaria("Alongar");
    relogio.acertar(SP_JA_NO_30);
    String xsrf = dona.cookie("XSRF-TOKEN");

    HttpResponse<String> doDia29 =
        dona.send(
            "PUT",
            TAREFAS + "/" + id + "/conclusoes/2026-12-29",
            null,
            "X-XSRF-TOKEN",
            xsrf,
            FUSO,
            NOVA_YORK);
    HttpResponse<String> doDia30 =
        dona.send(
            "PUT",
            TAREFAS + "/" + id + "/conclusoes/2026-12-30",
            null,
            "X-XSRF-TOKEN",
            xsrf,
            FUSO,
            NOVA_YORK);

    assertThat(doDia29.statusCode()).as(doDia29.body()).isEqualTo(200);
    assertThat(doDia30.statusCode()).isEqualTo(409);
    assertThat(conclusoes(id)).containsExactly("2026-12-29 Alongar");
  }
}
