package dev.prumo.tarefas;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.http.HttpResponse;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.JsonNode;

/**
 * Quem está em Nova York às 22h30 do dia 29 (em São Paulo já é 00h30 do dia 30) escreve no dia 29:
 * a tarefa avulsa sem prazo só existe no dia em que foi criada.
 */
class FusoDasEscritasTests extends TesteDeTarefas {

  private static final String NOVA_YORK = "America/New_York";

  @BeforeEach
  void saoPauloJaNoDia30() {
    relogio.acertar("2026-12-30T03:30:00Z");
  }

  private HttpResponse<String> noFuso(String metodo, String caminho, String corpo) {
    dona.get("/api/auth/me");
    return dona.send(
        metodo, caminho, corpo, "X-XSRF-TOKEN", dona.cookie("XSRF-TOKEN"), "X-Fuso", NOVA_YORK);
  }

  private long criarNoFuso(String titulo, String prazo) {
    HttpResponse<String> resposta = noFuso("POST", TAREFAS, corpo("AVULSA", titulo, prazo));
    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(201);
    return json(resposta).get("id").asLong();
  }

  private String titulosDoDia29() {
    return doDiaNoFuso()
        .get("avulsas")
        .valueStream()
        .map(t -> t.get("titulo").asString())
        .toList()
        .toString();
  }

  private JsonNode doDiaNoFuso() {
    HttpResponse<String> resposta = dona.get(TAREFAS, "X-Fuso", NOVA_YORK);
    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(200);
    return json(resposta);
  }

  @Test
  @DisplayName("criar uma avulsa sem prazo a deixa no dia de quem pede")
  void criarSemPrazo() {
    criarNoFuso("Solta", null);

    assertThat(titulosDoDia29()).isEqualTo("[Solta]");
  }

  @Test
  @DisplayName("criar com prazo no dia de quem pede é aceito, e não é prazo vencido")
  void criarComPrazoDeHoje() {
    HttpResponse<String> resposta = noFuso("POST", TAREFAS, corpo("AVULSA", "Pagar", "2026-12-29"));

    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(201);
  }

  @Test
  @DisplayName("editar vale para o dia de quem pede")
  void editar() {
    long id = criarNoFuso("Solta", null);

    HttpResponse<String> resposta =
        noFuso("PUT", TAREFAS + "/" + id, corpo(null, "Nova", "2026-12-29"));

    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(200);
    assertThat(json(resposta).get("titulo").asString()).isEqualTo("Nova");
  }

  @Test
  @DisplayName("remover vale para o dia de quem pede")
  void remover() {
    long id = criarNoFuso("Solta", null);

    HttpResponse<String> resposta = noFuso("DELETE", TAREFAS + "/" + id, null);

    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(204);
    assertThat(titulosDoDia29()).isEqualTo("[]");
  }

  @Test
  @DisplayName("reordenar vale para a seção do dia de quem pede")
  void reordenarSecao() {
    long primeira = criarNoFuso("Primeira", null);
    long segunda = criarNoFuso("Segunda", null);

    HttpResponse<String> resposta =
        noFuso(
            "PUT",
            TAREFAS + "/ordem",
            "{\"tipo\":\"AVULSA\",\"ids\":[%d,%d]}".formatted(segunda, primeira));

    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(200);
    assertThat(titulosDoDia29()).isEqualTo("[Segunda, Primeira]");
  }
}
