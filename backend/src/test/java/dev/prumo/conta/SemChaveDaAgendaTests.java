package dev.prumo.conta;

import static dev.prumo.conta.FakeGoogle.conta;
import static org.assertj.core.api.Assertions.assertThat;

import dev.prumo.TestcontainersConfiguration;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Import;

@SpringBootTest(
    webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
    properties = {
      "prumo.auth.google.client-id=cliente-de-teste",
      "prumo.auth.google.client-secret=segredo-de-teste",
      "prumo.auth.allowed-emails=dona@example.com",
      "prumo.agenda.token-key="
    })
@Import({TestcontainersConfiguration.class, FakeGoogleConfiguration.class})
class SemChaveDaAgendaTests {

  @LocalServerPort private int port;

  @Test
  @DisplayName("Sem a chave dos tokens o login funciona e conectar fica indisponível")
  void semChave() {
    TestBrowser browser = new TestBrowser(port);
    FakeGoogle.INSTANCE.login(browser, conta("dona@example.com", "Pessoa Fictícia"));

    var resposta = browser.get("/api/conta/agenda/conectar");

    assertThat(TesteDeAgenda.destino(resposta)).isEqualTo(TesteDeAgenda.RESULTADO + "indisponivel");
    assertThat(browser.get("/api/auth/me").statusCode()).isEqualTo(200);
  }
}
