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
import org.junit.jupiter.params.provider.EnumSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

/** Perfil local com o Google simulado, para percorrer todo caminho que lê a sessão. */
@SpringBootTest(
    webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
    properties = {
      "prumo.auth.google.client-id=cliente-de-teste",
      "prumo.auth.google.client-secret=segredo-de-teste",
      "prumo.auth.allowed-emails=dona@example.com",
      "prumo.auth.login-limit.max=1000"
    })
@Import({TestcontainersConfiguration.class, FakeGoogleConfiguration.class})
@ActiveProfiles("local")
@ExtendWith(OutputCaptureExtension.class)
class SessaoIlegivelTests {

  private static final Map<String, Object> DONA = conta("dona@example.com", "Dona Teste");

  @LocalServerPort private int port;
  @Autowired private JdbcClient jdbc;

  private TestBrowser browser;

  @DynamicPropertySource
  static void credencial(DynamicPropertyRegistry registry) {
    CredencialDeTeste.registrar(registry);
  }

  @BeforeEach
  void limpaBanco() {
    jdbc.sql("delete from spring_session").update();
    browser = new TestBrowser(port);
  }

  @ParameterizedTest
  @EnumSource
  @DisplayName("CA1: sessão que não pode mais ser lida responde 401, e não 500")
  void usuarioAtual(Estrago estrago, CapturedOutput log) {
    String cookie = entraEEstraga(estrago);

    HttpResponse<String> response = browser.get("/api/auth/me");

    assertThat(response.statusCode()).isEqualTo(401);
    assertThat(response.headers().firstValue("Content-Type"))
        .hasValueSatisfying(type -> assertThat(type).startsWith("application/problem+json"));
    assertThat(comCookie(cookie).get("/api/auth/me").statusCode()).isEqualTo(401);
    assertThat(log)
        .contains("Sessão ilegível ignorada")
        .doesNotContain("dona@example.com", "Dona Teste", cookie);
  }

  @ParameterizedTest
  @EnumSource
  @DisplayName("CA2: com a sessão ilegível, entrar pelo Google funciona no mesmo navegador")
  void entraPeloGoogle(Estrago estrago) {
    String ilegivel = entraEEstraga(estrago);

    HttpResponse<String> response = FakeGoogle.INSTANCE.login(browser, DONA);

    assertThat(response.statusCode()).isEqualTo(302);
    assertThat(response.headers().firstValue("Location")).contains("http://localhost:4200/");
    assertThat(browser.get("/api/auth/me").statusCode()).isEqualTo(200);
    assertThat(browser.cookies.get(TestBrowser.SESSAO)).isNotEqualTo(ilegivel);
    assertThat(comCookie(ilegivel).get("/api/auth/me").statusCode()).isEqualTo(401);
  }

  @ParameterizedTest
  @EnumSource
  @DisplayName("CA2: com a sessão ilegível, o login de teste funciona no mesmo navegador")
  void entraPeloLoginDeTeste(Estrago estrago) {
    String ilegivel = entraEEstraga(estrago);

    HttpResponse<String> response = browser.post("/api/auth/test-login", CredencialDeTeste.json());

    assertThat(response.statusCode()).isEqualTo(204);
    assertThat(browser.get("/api/auth/me").statusCode()).isEqualTo(200);
    assertThat(browser.cookies.get(TestBrowser.SESSAO)).isNotEqualTo(ilegivel);
    assertThat(comCookie(ilegivel).get("/api/auth/me").statusCode()).isEqualTo(401);
  }

  @Test
  @DisplayName("CA2: callback com o pedido de login ilegível volta para Entrar e permite repetir")
  void callbackComPedidoIlegivel() {
    String state = FakeGoogle.INSTANCE.start(browser).get("state");
    assertThat(
            jdbc.sql("update spring_session_attributes set attribute_bytes = '\\xdeadbeef'")
                .update())
        .isOne();

    HttpResponse<String> response =
        browser.get("/api/auth/callback/google?code=qualquer&state=" + state);

    assertThat(response.statusCode()).isEqualTo(302);
    assertThat(response.headers().firstValue("Location"))
        .contains("http://localhost:4200/entrar?erro=falha");
    FakeGoogle.INSTANCE.login(browser, DONA);
    assertThat(browser.get("/api/auth/me").statusCode()).isEqualTo(200);
  }

  @ParameterizedTest
  @EnumSource
  @DisplayName("CA3: sair com a sessão ilegível responde 204 e o cookie antigo não dá acesso")
  void sai(Estrago estrago) {
    String cookie = entraEEstraga(estrago);

    HttpResponse<String> response = browser.post("/api/auth/logout", null);

    assertThat(response.statusCode()).isEqualTo(204);
    assertThat(browser.cookies).doesNotContainKey(TestBrowser.SESSAO);
    assertThat(comCookie(cookie).get("/api/auth/me").statusCode()).isEqualTo(401);
    assertThat(jdbc.sql("select count(*) from spring_session").query(Long.class).single()).isZero();
  }

  private String entraEEstraga(Estrago estrago) {
    FakeGoogle.INSTANCE.login(browser, DONA);
    assertThat(browser.get("/api/auth/me").statusCode()).isEqualTo(200);
    assertThat(estrago.aplicar(jdbc)).isOne();
    return browser.cookies.get(TestBrowser.SESSAO);
  }

  private TestBrowser comCookie(String cookie) {
    TestBrowser outro = new TestBrowser(port);
    outro.cookies.put(TestBrowser.SESSAO, cookie);
    return outro;
  }
}
