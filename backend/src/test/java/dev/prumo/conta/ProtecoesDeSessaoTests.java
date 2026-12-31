package dev.prumo.conta;

import static dev.prumo.conta.FakeGoogle.conta;
import static org.assertj.core.api.Assertions.assertThat;

import dev.prumo.TestcontainersConfiguration;
import java.net.http.HttpResponse;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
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
@ExtendWith(OutputCaptureExtension.class)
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

    String dona =
        "{\"nome\":\"Dona Teste\",\"email\":\"dona@example.com\",\"areas\":{\"financas\":true,\"treino\":true,\"tarefas\":true,\"agenda\":true},\"areasEscolhidas\":false}";
    String outra =
        "{\"nome\":\"Outra Pessoa\",\"email\":\"outra@example.com\",\"areas\":{\"financas\":true,\"treino\":true,\"tarefas\":true,\"agenda\":true},\"areasEscolhidas\":false}";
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

  @ParameterizedTest
  @ValueSource(strings = {"/api/auth/login/outro", "/api/auth/login/GOOGLE"})
  @DisplayName("Início de login de provedor desconhecido responde 401, sem erro no log")
  void provedorDesconhecido(String path, CapturedOutput log) {
    HttpResponse<String> response = browser.get(path);

    assertThat(response.statusCode()).isEqualTo(401);
    assertThat(response.headers().firstValue("Content-Type"))
        .hasValueSatisfying(type -> assertThat(type).startsWith("application/problem+json"));
    assertThat(log).doesNotContain("Exception", " ERROR ");
  }

  @ParameterizedTest
  @CsvSource({
    "server_error, server_error",
    "texto-injetado-pela-url, desconhecida",
    "server_error_texto-injetado, desconhecida"
  })
  @DisplayName("O log traz a causa só quando ela é conhecida, nunca o texto da URL")
  void causaNoLog(String recebido, String registrado, CapturedOutput log) {
    String state = FakeGoogle.INSTANCE.start(browser).get("state");

    browser.get(
        "/api/auth/callback/google?error="
            + recebido
            + "&error_description=descricao-da-url&state="
            + state);

    assertThat(log)
        .contains("Login com Google recusado: falha (causa: " + registrado + ")")
        .doesNotContain("texto-injetado", "descricao-da-url");
  }

  @Test
  @DisplayName("O cookie do CSRF também é Secure e SameSite, e legível pelo frontend")
  void cookieDoCsrf() {
    assertThat(browser.get("/api/auth/me").headers().allValues("Set-Cookie"))
        .filteredOn(cookie -> cookie.startsWith(TestBrowser.CSRF + "="))
        .singleElement()
        .asString()
        .contains("Secure", "SameSite=Lax", "Path=/")
        .doesNotContain("HttpOnly");
  }

  @Test
  @DisplayName("Um nome maior que a coluna é cortado em 200 caracteres, sem impedir a entrada")
  void nomeLongo() {
    FakeGoogle.INSTANCE.login(browser, conta("dona@example.com", "n".repeat(250)));

    assertThat(browser.get("/api/auth/me").body()).contains("\"" + "n".repeat(200) + "\"");
  }
}
