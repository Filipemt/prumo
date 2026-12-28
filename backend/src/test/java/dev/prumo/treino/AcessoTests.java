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
class AcessoTests extends TesteDeTreino {

  @ParameterizedTest
  @CsvSource(
      delimiter = '|',
      textBlock =
          """
          GET    | /api/treino/fichas
          GET    | /api/treino/fichas/1
          POST   | /api/treino/fichas
          PUT    | /api/treino/fichas/1
          DELETE | /api/treino/fichas/1
          GET    | /api/treino/exercicios?trecho=a
          GET    | /api/treino/semana
          PUT    | /api/treino/semana/SEGUNDA
          DELETE | /api/treino/semana/SEGUNDA
          """)
  @DisplayName("CA8: sem login, toda operação é recusada e nada é gravado")
  void semLogin(String metodo, String caminho) {
    TestBrowser anonimo = new TestBrowser(port);
    anonimo.get("/api/auth/me");
    String corpo = metodo.startsWith("P") ? ficha("Intrusa", null, exercicio("X")) : null;

    HttpResponse<String> resposta =
        anonimo.send(metodo, caminho, corpo, "X-XSRF-TOKEN", anonimo.cookie("XSRF-TOKEN"));

    assertThat(resposta.statusCode()).isEqualTo(401);
    assertThat(contar("ficha") + contar("exercicio") + contar("plano_semana")).isZero();
  }

  @Test
  @DisplayName("CA8: escrita com sessão e sem o cabeçalho CSRF é recusada")
  void semCsrf() {
    HttpResponse<String> resposta = dona.send("POST", FICHAS, ficha("Intrusa", null));

    assertThat(resposta.statusCode()).isEqualTo(403);
    assertThat(contar("ficha")).isZero();
  }

  @Test
  @DisplayName("Pedidos aceitos e recusados não escrevem nomes no log")
  void logSemNomes(CapturedOutput log) {
    long id = criar("marca-ficticia-um", exercicio("marca-ficticia-dois"));
    editar(dona, id, ficha("marca-ficticia-tres", null, exercicio("marca-ficticia-quatro")));
    ler(dona, EXERCICIOS + "?trecho=marca-ficticia");
    dona.post(FICHAS, ficha("marca-ficticia-" + "a".repeat(200), null));
    dona.post(FICHAS, ficha("marca-ficticia", null, exercicio("marca-ficticia", "x", 1, 0, false)));
    excluir(dona, id);
    editar(dona, id, ficha("marca-ficticia-cinco", null));

    assertThat(log).doesNotContain("marca-ficticia");
  }
}
