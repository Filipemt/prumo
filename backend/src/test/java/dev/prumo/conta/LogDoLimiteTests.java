package dev.prumo.conta;

import static org.assertj.core.api.Assertions.assertThat;

import dev.prumo.LinhasDoLog;
import dev.prumo.LinhasDoLog.Linha;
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
    int inicio = saida.getAll().length();

    var resposta = browser.get("/api/auth/callback/google?code=codigo-sigiloso&state=b");

    assertThat(resposta.statusCode()).isEqualTo(429);
    // As linhas inteiras: qualquer coisa acrescentada a elas, como o IP, reprova.
    assertThat(LinhasDoLog.desde(saida, inicio))
        .extracting(Linha::texto)
        .containsExactly(
            "INFO Recebido pedido para concluir o login com Google "
                + "(GET /api/auth/callback/{provedor})",
            "WARN Não foi possível concluir o login com Google: "
                + "limite de tentativas (429, N ms)");
  }
}
