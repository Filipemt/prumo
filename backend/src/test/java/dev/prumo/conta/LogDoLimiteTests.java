package dev.prumo.conta;

import static org.assertj.core.api.Assertions.assertThat;

import dev.prumo.TestcontainersConfiguration;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Import;

@SpringBootTest(
    webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
    properties = {
      "prumo.auth.google.client-id=cliente-de-teste",
      "prumo.auth.google.client-secret=segredo-de-teste",
      "prumo.auth.login-limit.max=1"
    })
@Import(TestcontainersConfiguration.class)
@ExtendWith(OutputCaptureExtension.class)
class LogDoLimiteTests {

  @LocalServerPort private int port;

  @Test
  void limiteAtingidoViraAvisoSemEnderecoNemConsulta(CapturedOutput saida) {
    TestBrowser browser = new TestBrowser(port);
    browser.get("/api/auth/login/google");
    assertThat(saida).doesNotContain("Limite de tentativas");

    var resposta = browser.get("/api/auth/callback/google?code=codigo-sigiloso&state=b");

    assertThat(resposta.statusCode()).isEqualTo(429);
    // A linha inteira: qualquer coisa acrescentada ao aviso, como o IP, reprova.
    assertThat(saida.getAll().lines().filter(linha -> linha.contains("Limite de tentativas")))
        .singleElement()
        .asString()
        .contains(" WARN ")
        .matches(".* : Limite de tentativas de login atingido \\(nova tentativa em \\d+ s\\)");
    assertThat(saida).doesNotContain("codigo-sigiloso");
  }
}
