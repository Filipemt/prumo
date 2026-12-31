package dev.prumo.conta;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.params.provider.Arguments.arguments;

import dev.prumo.TestcontainersConfiguration;
import java.net.http.HttpResponse;
import java.util.Locale;
import java.util.stream.Stream;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Import;
import org.springframework.core.env.Environment;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

/** Perfil local, sem credencial do Google e sem lista de e-mails. */
@SpringBootTest(
    webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
    properties = "prumo.auth.login-limit.max=1000")
@Import(TestcontainersConfiguration.class)
@ActiveProfiles("local")
@ExtendWith(OutputCaptureExtension.class)
class PerfilLocalTests {

  @LocalServerPort private int port;
  @Autowired private JdbcClient jdbc;

  @DynamicPropertySource
  static void credencial(DynamicPropertyRegistry registry) {
    CredencialDeTeste.registrar(registry);
  }

  @Test
  @DisplayName("CA9: no perfil local o login de teste entra com o usuário fictício")
  void loginDeTeste(CapturedOutput log) {
    TestBrowser browser = new TestBrowser(port);

    HttpResponse<String> response = browser.post("/api/auth/test-login", CredencialDeTeste.json());

    assertThat(response.statusCode()).isEqualTo(204);
    assertThat(response.headers().allValues("Set-Cookie"))
        .anySatisfy(cookie ->
            assertThat(cookie)
                .startsWith(TestBrowser.SESSAO + "=")
                .contains("HttpOnly", "Secure", "SameSite=Lax"));
    assertThat(browser.get("/api/auth/me").body())
        .isEqualTo(
            "{\"nome\":\"Usuário de Teste\",\"email\":\"%s\",\"areas\":{\"financas\":true,\"treino\":true,\"tarefas\":true,\"agenda\":true},\"areasEscolhidas\":false}"
                .formatted(CredencialDeTeste.EMAIL));
    assertThat(log)
        .contains("Login de teste aceito (usuário ", "Conta criada (usuário ")
        .doesNotContain(CredencialDeTeste.SENHA, CredencialDeTeste.EMAIL);
    assertThat(jdbc.sql("select count(*) from usuario").query(Long.class).single()).isEqualTo(1);
  }

  @Test
  @DisplayName("O login de teste troca o identificador da sessão anterior, que deixa de valer")
  void loginDeTesteTrocaIdDeSessao() {
    TestBrowser browser = new TestBrowser(port);
    browser.post("/api/auth/test-login", CredencialDeTeste.json());
    String anterior = browser.cookies.get(TestBrowser.SESSAO);

    browser.post("/api/auth/test-login", CredencialDeTeste.json());

    assertThat(browser.cookies.get(TestBrowser.SESSAO)).isNotNull().isNotEqualTo(anterior);
    TestBrowser comCookieAnterior = new TestBrowser(port);
    comCookieAnterior.cookies.put(TestBrowser.SESSAO, anterior);
    assertThat(comCookieAnterior.get("/api/auth/me").statusCode()).isEqualTo(401);
  }

  @Test
  @DisplayName("O login de teste recusado é registrado sem o que foi digitado")
  void loginDeTesteRecusado(CapturedOutput log) {
    new TestBrowser(port)
        .post(
            "/api/auth/test-login", CredencialDeTeste.json("alguem@example.com", "senha-sigilosa"));

    assertThat(log)
        .contains("Não foi possível entrar com o usuário de teste: não autenticado (401, ")
        .doesNotContain("alguem@example.com", "senha-sigilosa");
  }

  static Stream<Arguments> credenciaisRecusadas() {
    String email = CredencialDeTeste.EMAIL;
    String senha = CredencialDeTeste.SENHA;
    return Stream.of(
        arguments("senha errada", CredencialDeTeste.json(email, senha + "x"), 401),
        arguments("outro e-mail", CredencialDeTeste.json("outro@example.com", senha), 401),
        arguments("senha vazia", CredencialDeTeste.json(email, ""), 400),
        arguments("corpo vazio", "{}", 400),
        arguments("corpo que não é JSON", "nao-e-json", 400));
  }

  @ParameterizedTest(name = "Login de teste recusa {0}")
  @MethodSource("credenciaisRecusadas")
  void loginDeTesteRecusa(String caso, String corpo, int status) {
    TestBrowser browser = new TestBrowser(port);

    HttpResponse<String> response = browser.post("/api/auth/test-login", corpo);

    assertThat(response.statusCode()).isEqualTo(status);
    assertThat(response.body()).doesNotContain("Exception", "Failed", "Invalid");
    assertThat(browser.cookies).doesNotContainKey(TestBrowser.SESSAO);
  }

  @Test
  @DisplayName("CA6: login de teste sem CSRF recebe 403")
  void loginDeTesteSemCsrf() {
    TestBrowser browser = new TestBrowser(port);

    assertThat(browser.send("POST", "/api/auth/test-login", CredencialDeTeste.json()).statusCode())
        .isEqualTo(403);
  }

  @Test
  @DisplayName("Sem credencial do Google, o início do login volta para Entrar com aviso")
  void semCredencialDoGoogle() {
    HttpResponse<String> response = new TestBrowser(port).get("/api/auth/login/google");

    assertThat(response.statusCode()).isEqualTo(302);
    assertThat(response.headers().firstValue("Location"))
        .contains("http://localhost:4200/entrar?erro=indisponivel");
  }

  @Test
  @DisplayName("O e-mail do login de teste não diferencia maiúsculas nem espaços nas pontas")
  void emailComOutraCaixa() {
    String email = " " + CredencialDeTeste.EMAIL.toUpperCase(Locale.ROOT) + " ";

    HttpResponse<String> response =
        new TestBrowser(port)
            .post("/api/auth/test-login", CredencialDeTeste.json(email, CredencialDeTeste.SENHA));

    assertThat(response.statusCode()).isEqualTo(204);
  }

  @Test
  @DisplayName("O perfil local escuta só na própria máquina")
  void soNaPropriaMaquina(@Autowired Environment environment) {
    assertThat(environment.getProperty("server.address")).isEqualTo("127.0.0.1");
  }
}
