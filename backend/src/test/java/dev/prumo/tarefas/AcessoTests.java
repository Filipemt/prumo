package dev.prumo.tarefas;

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
class AcessoTests extends TesteDeTarefas {

  @ParameterizedTest
  @CsvSource(
      delimiter = '|',
      textBlock =
          """
          GET    | /api/tarefas
          POST   | /api/tarefas
          PUT    | /api/tarefas/1
          DELETE | /api/tarefas/1
          PUT    | /api/tarefas/1/conclusoes/2026-12-22
          DELETE | /api/tarefas/1/conclusoes/2026-12-22
          PUT    | /api/tarefas/ordem
          """)
  @DisplayName("CA12: sem login, toda operação é recusada e nada é gravado")
  void semLogin(String metodo, String caminho) {
    TestBrowser anonimo = new TestBrowser(port);
    anonimo.get("/api/auth/me");
    String corpo = metodo.startsWith("P") ? corpo("DIARIA", "Intrusa", null) : null;

    HttpResponse<String> resposta =
        anonimo.send(metodo, caminho, corpo, "X-XSRF-TOKEN", anonimo.cookie("XSRF-TOKEN"));

    assertThat(resposta.statusCode()).isEqualTo(401);
    assertThat(gravadas()).isZero();
  }

  @Test
  @DisplayName("CA12: escrita com sessão e sem o cabeçalho CSRF é recusada")
  void semCsrf() {
    HttpResponse<String> resposta = dona.send("POST", TAREFAS, corpo("DIARIA", "Intrusa", null));

    assertThat(resposta.statusCode()).isEqualTo(403);
    assertThat(gravadas()).isZero();
  }

  @Test
  @DisplayName("Tarefa de outro dono não aparece, e toda operação nela é 404 sem efeito")
  void outroDono() {
    long alheia = diaria("Só da dona");
    marcar(dona, alheia, HOJE);
    TestBrowser outra = entrar("outra@example.com");

    assertThat(doDia(outra).get("diarias")).isEmpty();
    for (HttpResponse<String> resposta :
        new HttpResponse[] {
          editar(outra, alheia, "Invadida", null),
          marcar(outra, alheia, HOJE),
          desmarcar(outra, alheia, HOJE),
          remover(outra, alheia)
        }) {
      assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(404);
    }
    assertThat(reordenar(outra, "DIARIA", alheia).statusCode()).isEqualTo(409);
    assertThat(titulos("diarias")).containsExactly("Só da dona");
    assertThat(conclusoes(alheia)).containsExactly("2026-12-22 Só da dona");
  }

  @Test
  @DisplayName("Pedidos aceitos e recusados não escrevem o título no log")
  void logSemTitulo(CapturedOutput log) {
    long id = avulsa("marca-ficticia-um", null);
    long outra = avulsa("marca-ficticia-dois", null);

    assertStatus(editar(dona, id, "marca-ficticia-tres", null), 200);
    assertStatus(marcar(dona, id, HOJE), 200);
    assertStatus(desmarcar(dona, id, HOJE), 200);
    assertStatus(reordenar(dona, "AVULSA", outra, id), 200);
    assertThat(doDia(dona).get("avulsas")).hasSize(2);
    assertStatus(remover(dona, id), 204);

    assertStatus(editar(dona, outra, "marca-ficticia-quatro", ONTEM), 400);
    assertStatus(
        dona.post(TAREFAS, corpo("DIARIA", "marca-ficticia-" + "a".repeat(200), null)), 400);
    assertStatus(marcar(dona, outra, ONTEM), 409);
    assertStatus(reordenar(dona, "DIARIA", outra), 409);
    assertStatus(editar(dona, id, "marca-ficticia-cinco", null), 404);

    assertThat(log).doesNotContain("marca-ficticia");
  }

  private static void assertStatus(HttpResponse<String> resposta, int status) {
    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(status);
  }
}
