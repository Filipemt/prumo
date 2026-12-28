package dev.prumo.treino;

import static org.assertj.core.api.Assertions.assertThat;

import dev.prumo.conta.TestBrowser;
import java.net.http.HttpResponse;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;

@ExtendWith(OutputCaptureExtension.class)
class AcessoDeSessaoTests extends TesteDeSessao {

  @ParameterizedTest
  @CsvSource(
      delimiter = '|',
      textBlock =
          """
          GET    | /api/treino/hoje
          POST   | /api/treino/sessoes
          PUT    | /api/treino/sessoes/1/exercicios/1
          POST   | /api/treino/sessoes/1/conclusao
          DELETE | /api/treino/sessoes/1
          GET    | /api/treino/exercicios/1/ultima-carga
          """)
  @DisplayName("CA11: sem login, toda operação é recusada")
  void semLogin(String metodo, String caminho) {
    TestBrowser anonimo = new TestBrowser(port);
    anonimo.get("/api/auth/me");
    String corpo = metodo.startsWith("P") ? "{\"fichaId\":1,\"feito\":true}" : null;

    HttpResponse<String> resposta =
        anonimo.send(metodo, caminho, corpo, "X-XSRF-TOKEN", anonimo.cookie("XSRF-TOKEN"));

    assertThat(resposta.statusCode()).isEqualTo(401);
    assertThat(contar("sessao_treino")).isZero();
  }

  @Test
  @DisplayName("O treino de outra pessoa não é visto, marcado, concluído nem descartado")
  void outroDono() {
    long sessao = iniciado(criar("Treino A", supino()));
    TestBrowser outra = entrar("outra@example.com");

    assertThat(ler(outra, HOJE).get("treinos")).isEmpty();
    for (HttpResponse<String> resposta :
        new HttpResponse[] {
          marcar(outra, sessao, 1, true, 10), concluir(outra, sessao), descartar(outra, sessao)
        }) {
      assertThat(resposta.statusCode()).isEqualTo(404);
      assertThat(json(resposta).get("detail").asString()).isEqualTo("Treino não encontrado.");
    }
    assertThat(linhas(ler(dona, HOJE).get("treinos").get(0))).containsExactly("Supino aberto -/-");
    assertThat(ler(dona, HOJE).get("treinos").get(0).get("fim").isNull()).isTrue();
  }

  @Test
  @DisplayName("Treino em andamento de uma pessoa não impede o de outra")
  void umPorPessoa() {
    iniciado(criar("Treino A", supino()));
    TestBrowser outra = entrar("outra@example.com");
    HttpResponse<String> ficha = outra.post(FICHAS, ficha("Treino A", null, supino()));

    assertThat(iniciar(outra, json(ficha).get("id").asLong()).statusCode()).isEqualTo(201);
  }

  @Test
  @DisplayName("Pedidos aceitos e recusados não escrevem nomes no log")
  void logSemNomes(CapturedOutput log) {
    long a = criar("marca-ficticia-um", exercicio("marca-ficticia-dois"));
    long sessao = iniciado(a);
    iniciar(dona, a);
    marcado(sessao, 1, true, 80);
    marcar(dona, sessao, 1, true, "\"marca-ficticia-tres\"");
    ler(dona, HOJE);
    concluido(sessao);
    concluir(dona, sessao);

    assertThat(log).doesNotContain("marca-ficticia");
  }
}
