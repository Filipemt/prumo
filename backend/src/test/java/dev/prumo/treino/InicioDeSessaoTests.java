package dev.prumo.treino;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.http.HttpResponse;
import java.util.List;
import java.util.concurrent.CompletableFuture;
import java.util.stream.IntStream;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import tools.jackson.databind.JsonNode;

class InicioDeSessaoTests extends TesteDeSessao {

  @Test
  @DisplayName("CA2: inicia a ficha escolhida no descanso, com a hora, sem mudar o plano")
  void iniciaNoDescanso() {
    long b = criar("Treino B", supino(), barra());
    escolher(dona, "SEGUNDA", b);
    String plano = semana(dona);

    HttpResponse<String> resposta = iniciar(dona, b);

    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(201);
    JsonNode treino = json(resposta);
    assertThat(treino.get("fichaId").asLong()).isEqualTo(b);
    assertThat(treino.get("fichaNome").asString()).isEqualTo("Treino B");
    assertThat(treino.get("dia").asString()).isEqualTo("2026-12-22");
    assertThat(treino.get("inicio").asString()).isEqualTo("2026-12-22T15:00:00Z");
    assertThat(treino.get("fim").isNull()).isTrue();
    assertThat(treino.get("duracaoSegundos").isNull()).isTrue();
    assertThat(linhas(treino)).containsExactly("Supino aberto -/-", "Barra fixa aberto -/-");
    assertThat(semana(dona)).isEqualTo(plano);
  }

  @Test
  @DisplayName("CA3: com um treino em andamento, iniciar outro é erro")
  void umPorVez() {
    long a = criar("Treino A", supino());
    long b = criar("Treino B", barra());
    iniciado(a);

    for (long ficha : List.of(a, b)) {
      HttpResponse<String> resposta = iniciar(dona, ficha);
      assertThat(resposta.statusCode()).isEqualTo(409);
      assertThat(json(resposta).get("detail").asString())
          .isEqualTo("Já há um treino em andamento.");
    }
    assertThat(contar("sessao_treino")).isEqualTo(1);
  }

  @Test
  @DisplayName("CA3: dois inícios simultâneos abrem um só, e o outro recebe o erro")
  void iniciosSimultaneos() {
    long a = criar("Treino A", supino());
    jdbc.sql(
            """
            create function atrasar_treino() returns trigger language plpgsql as
            $$ begin perform pg_sleep(0.5); return null; end $$
            """)
        .update();
    jdbc.sql(
            "create constraint trigger atraso_de_treino after insert on sessao_treino"
                + " deferrable initially deferred for each row execute function atrasar_treino()")
        .update();
    dona.get("/api/auth/me");

    List<CompletableFuture<HttpResponse<String>>> pedidos =
        IntStream.range(0, 2)
            .mapToObj(n ->
                CompletableFuture.supplyAsync(() -> dona.post(SESSOES, "{\"fichaId\":" + a + "}")))
            .toList();

    assertThat(pedidos.stream().map(p -> p.join().statusCode()))
        .containsExactlyInAnyOrder(201, 409);
  }

  @AfterEach
  void removeAtraso() {
    jdbc.sql("drop trigger if exists atraso_de_treino on sessao_treino").update();
    jdbc.sql("drop function if exists atrasar_treino()").update();
  }

  @Test
  @DisplayName("CA9: depois de concluir, é permitido iniciar a mesma ficha ou outra")
  void outroNoMesmoDia() {
    long a = criar("Treino A", supino());
    long b = criar("Treino B", barra());
    concluido(iniciado(a));
    concluido(iniciado(a));
    iniciado(b);

    assertThat(contar("sessao_treino")).isEqualTo(3);
  }

  @Test
  @DisplayName("Ficha inexistente, excluída ou de outra pessoa não inicia treino")
  void fichaQueNaoVale() {
    long excluida = criar("Treino A", supino());
    excluir(dona, excluida);
    long alheia = criar("Treino B", supino());

    assertThat(iniciar(dona, excluida).statusCode()).isEqualTo(404);
    assertThat(iniciar(dona, 999_999).statusCode()).isEqualTo(404);
    assertThat(iniciar(entrar("outra@example.com"), alheia).statusCode()).isEqualTo(404);
    assertThat(contar("sessao_treino")).isZero();
  }

  @ParameterizedTest
  @ValueSource(strings = {"null", "\"abc\"", "1.5"})
  @DisplayName("Pedido de início sem uma ficha válida é recusado no campo")
  void pedidoInvalido(String ficha) {
    HttpResponse<String> resposta = iniciar(dona, ficha);

    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(400);
    assertThat(json(resposta).get("erros").has("fichaId")).isTrue();
  }
}
