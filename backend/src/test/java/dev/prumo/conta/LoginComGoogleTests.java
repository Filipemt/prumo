package dev.prumo.conta;

import static dev.prumo.conta.FakeGoogle.conta;
import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.params.provider.Arguments.arguments;

import dev.prumo.TestcontainersConfiguration;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Date;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Stream;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.MethodSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

@SpringBootTest(
    webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
    properties = {
      "prumo.auth.google.client-id=cliente-de-teste",
      "prumo.auth.google.client-secret=segredo-de-teste",
      "prumo.auth.allowed-emails=dona@example.com, Outra@Example.com",
      "prumo.auth.login-limit.max=1000"
    })
@Import({TestcontainersConfiguration.class, FakeGoogleConfiguration.class})
class LoginComGoogleTests {

  private static final String ENTRAR = "http://localhost:4200/entrar?erro=";

  @LocalServerPort private int port;
  @Autowired private JdbcClient jdbc;

  private TestBrowser browser;

  // Com as variáveis definidas, a ausência do usuário fictício se deve só ao perfil.
  @DynamicPropertySource
  static void credencialDeTeste(DynamicPropertyRegistry registry) {
    CredencialDeTeste.registrar(registry);
  }

  @BeforeEach
  void limpaBanco() {
    jdbc.sql("delete from spring_session").update();
    jdbc.sql("delete from usuario").update();
    browser = new TestBrowser(port);
  }

  @Test
  @DisplayName("CA1: e-mail autorizado cria sessão em cookie HttpOnly, Secure e SameSite")
  void emailAutorizadoCriaSessao() {
    HttpResponse<String> response =
        FakeGoogle.INSTANCE.login(browser, conta("dona@example.com", "Dona Teste"));

    assertThat(response.statusCode()).isEqualTo(302);
    assertThat(response.headers().firstValue("Location")).contains("http://localhost:4200/");
    assertThat(response.headers().allValues("Set-Cookie"))
        .filteredOn(cookie -> cookie.startsWith(TestBrowser.SESSAO + "="))
        .singleElement()
        .asString()
        .contains("HttpOnly", "Secure", "SameSite=Lax", "Path=/");
    assertThat(browser.get("/api/auth/me").statusCode()).isEqualTo(200);
  }

  @Test
  @DisplayName("CA1: no primeiro acesso o usuário é gravado, uma única vez")
  void primeiroAcessoGravaUsuario() {
    FakeGoogle.INSTANCE.login(browser, conta("DONA@example.com", "Dona Teste"));
    FakeGoogle.INSTANCE.login(new TestBrowser(port), conta("dona@example.com", "Dona Teste"));

    assertThat(usuarios()).containsExactly("dona@example.com");
  }

  @ParameterizedTest(name = "CA2: {0} (verificado={1}) é negado sem criar usuário nem sessão")
  @CsvSource({
    "intruso@example.com, true",
    "dona@example.com.evil.test, true",
    "dona@example.com, false"
  })
  void contaNaoAutorizadaNaoEntra(String email, boolean verificado) {
    HttpResponse<String> response =
        FakeGoogle.INSTANCE.login(
            browser, Map.of("sub", "1", "email", email, "email_verified", verificado, "name", "X"));

    assertThat(response.headers().firstValue("Location")).contains(ENTRAR + "nao_autorizado");
    assertThat(usuarios()).isEmpty();
    assertThat(sessoes()).isZero();
    assertThat(browser.get("/api/auth/me").statusCode()).isEqualTo(401);
  }

  static Stream<Arguments> idTokensInvalidos() {
    return Stream.of(
        arguments("assinado por outra chave", FakeGoogle.ASSINATURA_FORJADA, true),
        arguments("de outro cliente", "aud", "outro-cliente"),
        arguments("de outro emissor", "iss", "https://emissor.evil.test"),
        arguments("com emissor sem https://", "iss", "accounts.google.com"),
        arguments("vencido", "exp", Date.from(Instant.parse("2020-01-01T00:00:00Z"))),
        arguments("com nonce de outro pedido", "nonce", "outro-nonce"));
  }

  @ParameterizedTest(name = "ID token {0} é recusado, mesmo com e-mail autorizado")
  @MethodSource("idTokensInvalidos")
  void idTokenInvalido(String caso, String claim, Object valor) {
    Map<String, Object> claims = new HashMap<>(conta("dona@example.com", "Dona Teste"));
    claims.put(claim, valor);

    HttpResponse<String> response = FakeGoogle.INSTANCE.login(browser, claims);

    assertThat(response.headers().firstValue("Location")).contains(ENTRAR + "falha");
    assertThat(usuarios()).isEmpty();
    assertThat(sessoes()).isZero();
  }

  @Test
  @DisplayName("Login cancelado no Google volta para Entrar, sem sessão")
  void loginCancelado() {
    String state = FakeGoogle.INSTANCE.start(browser).get("state");

    HttpResponse<String> response =
        browser.get("/api/auth/callback/google?error=access_denied&state=" + state);

    assertThat(response.headers().firstValue("Location")).contains(ENTRAR + "cancelado");
    assertThat(sessoes()).isZero();
  }

  @ParameterizedTest(name = "Falha no retorno ({0}) volta para Entrar sem detalhe interno")
  @CsvSource({
    "code=codigo-inventado&state=STATE",
    "code=codigo-inventado&state=outro-state",
    "error=server_error&error_description=detalhe-interno&state=STATE"
  })
  void falhaNoRetorno(String query) {
    String state = FakeGoogle.INSTANCE.start(browser).get("state");

    HttpResponse<String> response =
        browser.get("/api/auth/callback/google?" + query.replace("STATE", state));

    assertThat(response.headers().firstValue("Location")).contains(ENTRAR + "falha");
    assertThat(sessoes()).isZero();
  }

  @Test
  @DisplayName("Falha de outra tentativa não derruba quem já está com sessão")
  void falhaNaoDerrubaSessaoExistente() {
    FakeGoogle.INSTANCE.login(browser, conta("dona@example.com", "Dona Teste"));

    FakeGoogle.INSTANCE.login(browser, conta("intruso@example.com", "Intruso"));

    assertThat(browser.get("/api/auth/me").statusCode()).isEqualTo(200);
  }

  @Test
  @DisplayName(
      "O pedido ao Google usa só os escopos de login, state, nonce, PKCE e a origem pública")
  void pedidoAoGoogle() {
    Map<String, String> query = FakeGoogle.INSTANCE.start(browser);

    assertThat(query.get("scope").split("[ +]"))
        .containsExactlyInAnyOrder("openid", "email", "profile");
    assertThat(query).containsKeys("state", "nonce", "code_challenge");
    assertThat(query.get("code_challenge_method")).isEqualTo("S256");
    assertThat(query.get("redirect_uri"))
        .isEqualTo("http://localhost:4200/api/auth/callback/google");
  }

  @ParameterizedTest(name = "CA3: sem sessão, {0} recebe 401")
  @CsvSource({"/api/auth/me", "/api/qualquer-coisa", "/api/auth/me?redirect=https://evil.test"})
  void semSessaoRecebe401(String path) {
    HttpResponse<String> response = browser.get(path, "Accept", "text/html");

    assertThat(response.statusCode()).isEqualTo(401);
    assertThat(response.headers().firstValue("Content-Type"))
        .hasValueSatisfying(type -> assertThat(type).startsWith("application/problem+json"));
    assertThat(response.body()).contains("\"status\":401", "Entre para continuar.");
    assertThat(browser.cookies).doesNotContainKey(TestBrowser.SESSAO);
    assertThat(sessoes()).isZero();
  }

  @Test
  @DisplayName("Fora de /api o padrão é negar")
  void foraDaApiNega() {
    assertThat(browser.get("/login").statusCode()).isEqualTo(401);
    FakeGoogle.INSTANCE.login(browser, conta("dona@example.com", "Dona Teste"));
    assertThat(browser.get("/qualquer").statusCode()).isEqualTo(403);
  }

  @Test
  @DisplayName("CA4: o usuário atual traz nome, e-mail e áreas, sem token do Google")
  void usuarioAtual() {
    FakeGoogle.INSTANCE.login(browser, conta("outra@example.com", "Outra Pessoa"));

    String body = browser.get("/api/auth/me").body();

    assertThat(body)
        .isEqualTo(
            "{\"nome\":\"Outra Pessoa\",\"email\":\"outra@example.com\",\"areas\":{\"financas\":true,\"treino\":true,\"tarefas\":true,\"agenda\":true},\"areasEscolhidas\":false}");
  }

  @Test
  @DisplayName("Tokens do Google não vão para a sessão gravada no banco")
  void tokensNaoSaoPersistidos() {
    FakeGoogle.INSTANCE.login(browser, conta("dona@example.com", "Dona Teste"));

    String gravado =
        jdbc
            .sql("select attribute_bytes from spring_session_attributes")
            .query(byte[].class)
            .list()
            .stream()
            .map(bytes -> new String(bytes, StandardCharsets.ISO_8859_1))
            .reduce("", String::concat);

    assertThat(gravado)
        .contains("dona@example.com")
        .doesNotContain(
            FakeGoogle.INSTANCE.lastIdToken,
            FakeGoogle.ACCESS_TOKEN,
            FakeGoogle.REFRESH_TOKEN,
            "OidcIdToken",
            "OidcUserAuthority");
  }

  @Test
  @DisplayName("CA5: ao sair a sessão é encerrada e o cookie antigo recebe 401")
  void sair() {
    FakeGoogle.INSTANCE.login(browser, conta("dona@example.com", "Dona Teste"));
    browser.get("/api/auth/me");
    String cookieAntigo = browser.cookies.get(TestBrowser.SESSAO);

    HttpResponse<String> response = browser.post("/api/auth/logout", null);

    assertThat(response.statusCode()).isEqualTo(204);
    assertThat(browser.cookies).doesNotContainKey(TestBrowser.SESSAO);
    assertThat(sessoes()).isZero();
    TestBrowser comCookieAntigo = new TestBrowser(port);
    comCookieAntigo.cookies.put(TestBrowser.SESSAO, cookieAntigo);
    assertThat(comCookieAntigo.get("/api/auth/me").statusCode()).isEqualTo(401);
  }

  @Test
  @DisplayName("CA6: escrita sem CSRF válido recebe 403 e não tem efeito")
  void escritaSemCsrf() {
    FakeGoogle.INSTANCE.login(browser, conta("dona@example.com", "Dona Teste"));
    browser.get("/api/auth/me");

    List<HttpResponse<String>> recusadas =
        List.of(
            browser.send("POST", "/api/auth/logout", null),
            browser.send("POST", "/api/auth/logout", null, "X-XSRF-TOKEN", "forjado"),
            browser.send("DELETE", "/api/qualquer-coisa", null),
            browser.send("PUT", "/api/qualquer-coisa", "{}", "X-XSRF-TOKEN", ""));

    assertThat(recusadas).allSatisfy(r -> assertThat(r.statusCode()).isEqualTo(403));
    assertThat(recusadas.getFirst().body()).contains("\"status\":403");
    assertThat(browser.get("/api/auth/me").statusCode()).isEqualTo(200);
  }

  @Test
  @DisplayName("O login troca o identificador de sessão anterior")
  void loginTrocaIdDeSessao() {
    FakeGoogle.INSTANCE.start(browser);
    String antes = browser.cookies.get(TestBrowser.SESSAO);

    FakeGoogle.INSTANCE.login(browser, conta("dona@example.com", "Dona Teste"));

    assertThat(browser.cookies.get(TestBrowser.SESSAO)).isNotNull().isNotEqualTo(antes);
  }

  @ParameterizedTest(name = "CA8: sessão sem uso há {0} dias responde {1}")
  @CsvSource({"29, 200", "31, 401"})
  void sessaoExpiraComTrintaDiasSemUso(long dias, int status) {
    FakeGoogle.INSTANCE.login(browser, conta("dona@example.com", "Dona Teste"));
    assertThat(
            jdbc.sql("select max_inactive_interval from spring_session")
                .query(Integer.class)
                .single())
        .isEqualTo(30 * 24 * 60 * 60);
    jdbc.sql(
            "update spring_session set last_access_time = last_access_time - :ms,"
                + " expiry_time = expiry_time - :ms")
        .param("ms", dias * 24 * 60 * 60 * 1000)
        .update();

    assertThat(browser.get("/api/auth/me").statusCode()).isEqualTo(status);
  }

  @Test
  @DisplayName("CA9: fora do perfil local não existe usuário fictício nem login de teste")
  void semPerfilLocalNaoHaLoginDeTeste() {
    String credencial = CredencialDeTeste.json();

    assertThat(browser.post("/api/auth/test-login", credencial).statusCode()).isEqualTo(401);
    assertThat(usuarios()).isEmpty();
    FakeGoogle.INSTANCE.login(browser, conta("dona@example.com", "Dona Teste"));
    assertThat(browser.post("/api/auth/test-login", credencial).statusCode()).isEqualTo(404);
  }

  private List<String> usuarios() {
    return jdbc.sql("select email from usuario").query(String.class).list();
  }

  private long sessoes() {
    return jdbc.sql("select count(*) from spring_session").query(Long.class).single();
  }
}
