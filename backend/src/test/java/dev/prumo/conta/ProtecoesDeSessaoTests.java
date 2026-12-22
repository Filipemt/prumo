package dev.prumo.conta;

import static dev.prumo.conta.FakeGoogle.conta;
import static org.assertj.core.api.Assertions.assertThat;

import dev.prumo.TestcontainersConfiguration;
import java.net.http.HttpResponse;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.simple.JdbcClient;

/** Propriedades de segurança que precisam continuar valendo depois de mudanças futuras. */
@SpringBootTest(
    webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
    properties = {
      "prumo.auth.google.client-id=cliente-de-teste",
      "prumo.auth.google.client-secret=segredo-de-teste",
      "prumo.auth.allowed-emails=dona@example.com,outra@example.com",
      "prumo.auth.login-limit.max=1000"
    })
@Import({TestcontainersConfiguration.class, FakeGoogleConfiguration.class})
class ProtecoesDeSessaoTests {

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
  @DisplayName("E-mail sem a indicação email_verified é recusado, mesmo estando na lista")
  void emailSemVerificacaoInformada() {
    HttpResponse<String> response =
        FakeGoogle.INSTANCE.login(
            browser, Map.of("sub", "1", "email", "dona@example.com", "name", "Dona"));

    assertThat(response.headers().firstValue("Location"))
        .contains("http://localhost:4200/entrar?erro=nao_autorizado");
    assertThat(jdbc.sql("select count(*) from usuario").query(Long.class).single()).isZero();
  }

  @Test
  @DisplayName("Com duas contas no mesmo banco, cada sessão vê só a própria identidade")
  void cadaContaVeASiMesma() {
    TestBrowser segundo = new TestBrowser(port);
    FakeGoogle.INSTANCE.login(browser, conta("dona@example.com", "Dona Teste"));
    FakeGoogle.INSTANCE.login(segundo, conta("outra@example.com", "Outra Pessoa"));
    TestBrowser deNovo = new TestBrowser(port);
    FakeGoogle.INSTANCE.login(deNovo, conta("outra@example.com", "Outra Pessoa"));

    String dona = "{\"nome\":\"Dona Teste\",\"email\":\"dona@example.com\"}";
    String outra = "{\"nome\":\"Outra Pessoa\",\"email\":\"outra@example.com\"}";
    assertThat(browser.get("/api/auth/me").body()).isEqualTo(dona);
    assertThat(segundo.get("/api/auth/me").body()).isEqualTo(outra);
    assertThat(deNovo.get("/api/auth/me").body()).isEqualTo(outra);
  }

  @Test
  @DisplayName("Sair por GET não encerra a sessão: a saída exige POST com CSRF")
  void sairPorGetNaoEncerra() {
    FakeGoogle.INSTANCE.login(browser, conta("dona@example.com", "Dona Teste"));

    HttpResponse<String> response = browser.get("/api/auth/logout");

    assertThat(response.statusCode()).isNotEqualTo(204);
    assertThat(browser.get("/api/auth/me").statusCode()).isEqualTo(200);
  }
}
