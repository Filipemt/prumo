package dev.prumo.treino;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.http.HttpResponse;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

/**
 * Quem está em Nova York às 22h30 do dia 29 (em São Paulo já é 00h30 do dia 30) treina no dia 29: o
 * treino iniciado ali está em andamento, e não encerrado, para tudo o que o corrige ou lista.
 */
class FusoDasSessoesTests extends TesteDeHistorico {

  private static final String NOVA_YORK = "America/New_York";

  private long ficha;
  private long sessao;

  @BeforeEach
  void treinoIniciadoNoDia29() {
    ficha = criar("Treino A", supino());
    relogio.acertar("2026-12-30T03:30:00Z");
    HttpResponse<String> iniciado = noFuso("POST", SESSOES, "{\"fichaId\":" + ficha + "}");
    assertThat(iniciado.statusCode()).as(iniciado.body()).isEqualTo(201);
    sessao = json(iniciado).get("id").asLong();
  }

  private HttpResponse<String> noFuso(String metodo, String caminho, String corpo) {
    dona.get("/api/auth/me");
    return dona.send(
        metodo, caminho, corpo, "X-XSRF-TOKEN", dona.cookie("XSRF-TOKEN"), "X-Fuso", NOVA_YORK);
  }

  private HttpResponse<String> marcarNoFuso() {
    return noFuso("PUT", SESSOES + "/" + sessao + "/exercicios/1", "{\"feito\":true,\"carga\":80}");
  }

  @Test
  @DisplayName("marcar um exercício vale para o treino do dia de quem pede")
  void marcar() {
    HttpResponse<String> resposta = marcarNoFuso();

    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(200);
  }

  @Test
  @DisplayName("concluir vale para o treino em andamento do dia de quem pede")
  void concluirTreino() {
    HttpResponse<String> resposta = noFuso("POST", SESSOES + "/" + sessao + "/conclusao", null);

    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(200);
    assertThat(json(resposta).get("fim").isNull()).isFalse();
  }

  @Test
  @DisplayName("descartar vale para o treino em andamento do dia de quem pede")
  void descartarTreino() {
    HttpResponse<String> resposta = noFuso("DELETE", SESSOES + "/" + sessao, null);

    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(204);
  }

  @Test
  @DisplayName("o treino em andamento do dia de quem pede não entra no histórico")
  void historico() {
    marcarNoFuso();

    HttpResponse<String> resposta = dona.get(HISTORICO, "X-Fuso", NOVA_YORK);

    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(200);
    assertThat(json(resposta).get("treinos")).isEmpty();
  }

  @Test
  @DisplayName("o treino em andamento do dia de quem pede não entra na evolução da carga")
  void evolucao() {
    marcarNoFuso();
    long exercicio = exercicioId(ficha, 1);

    HttpResponse<String> resposta = dona.get(cargas(exercicio), "X-Fuso", NOVA_YORK);

    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(200);
    assertThat(json(resposta).get("cargas")).isEmpty();
  }

  @Test
  @DisplayName("o treino em andamento do dia de quem pede não conta como última carga")
  void ultimaCargaDoExercicio() {
    marcarNoFuso();
    long exercicio = exercicioId(ficha, 1);

    HttpResponse<String> resposta =
        dona.get(EXERCICIOS + "/" + exercicio + "/ultima-carga", "X-Fuso", NOVA_YORK);

    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(200);
    assertThat(json(resposta).get("carga").isNull()).isTrue();
  }
}
