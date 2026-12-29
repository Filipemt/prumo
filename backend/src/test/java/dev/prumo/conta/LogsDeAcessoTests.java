package dev.prumo.conta;

import static dev.prumo.conta.FakeGoogle.conta;
import static org.assertj.core.api.Assertions.assertThat;

import dev.prumo.TestcontainersConfiguration;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.simple.JdbcClient;

@SpringBootTest(
    webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
    properties = {
      "prumo.auth.google.client-id=cliente-de-teste",
      "prumo.auth.google.client-secret=segredo-de-teste",
      "prumo.auth.allowed-emails=dona@example.com",
      "prumo.auth.login-limit.max=1000"
    })
@Import({TestcontainersConfiguration.class, FakeGoogleConfiguration.class})
@ExtendWith(OutputCaptureExtension.class)
class LogsDeAcessoTests {

  @LocalServerPort private int port;
  @Autowired private JdbcClient jdbc;

  private TestBrowser browser;

  @BeforeEach
  void limpaBanco() {
    jdbc.sql("delete from spring_session").update();
    jdbc.sql("delete from usuario").update();
    browser = new TestBrowser(port);
  }

  @Test
  @DisplayName("Login e logout registram o id do usuário, sem e-mail, nome, token ou sessão")
  void loginELogout(CapturedOutput saida) {
    FakeGoogle.INSTANCE.login(browser, conta("dona@example.com", "Dona Sigilosa"));
    long id = jdbc.sql("select id from usuario").query(Long.class).single();
    String sessao = browser.cookie(TestBrowser.SESSAO);

    assertThat(browser.post("/api/auth/logout", null).statusCode()).isEqualTo(204);

    assertThat(saida)
        .containsOnlyOnce("Conta criada (usuário " + id + ")")
        .containsOnlyOnce("Login com Google aceito (usuário " + id + ")")
        .containsOnlyOnce("Logout (usuário " + id + ")")
        .doesNotContain("dona@example.com", "Sigilosa", sessao, FakeGoogle.ACCESS_TOKEN);
  }

  @Test
  @DisplayName("Entrar de novo não registra conta criada")
  void segundoLogin(CapturedOutput saida) {
    FakeGoogle.INSTANCE.login(browser, conta("dona@example.com", "Dona Sigilosa"));
    FakeGoogle.INSTANCE.login(new TestBrowser(port), conta("dona@example.com", "Dona Sigilosa"));

    assertThat(saida).containsOnlyOnce("Conta criada (usuário ");
  }

  @Test
  @DisplayName("Visita sem login, logout anônimo e health não entram no log")
  void semRuido(CapturedOutput saida) {
    assertThat(browser.get("/api/auth/me").statusCode()).isEqualTo(401);
    assertThat(browser.post("/api/auth/logout", null).statusCode()).isEqualTo(204);
    browser.get("/api/health");

    assertThat(saida).doesNotContain("Logout", "Login", "Requisição recusada", " WARN ");
  }

  @Test
  @DisplayName("Escrita sem CSRF é registrada como recusada")
  void semCsrf(CapturedOutput saida) {
    assertThat(browser.send("POST", "/api/auth/logout", null).statusCode()).isEqualTo(403);

    assertThat(saida).contains("WARN", "Requisição recusada com 403 (causa: MissingCsrfToken");
  }
}
