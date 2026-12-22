package dev.prumo.conta;

import static org.assertj.core.api.Assertions.assertThat;

import dev.prumo.TestcontainersConfiguration;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

@SpringBootTest(
    webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
    properties = "prumo.auth.login-limit.max=2")
@Import(TestcontainersConfiguration.class)
@ActiveProfiles("local")
class LimiteDoLoginDeTesteTests {

  @LocalServerPort private int port;

  @DynamicPropertySource
  static void credencial(DynamicPropertyRegistry registry) {
    CredencialDeTeste.registrar(registry);
  }

  @Test
  @DisplayName("CA10: o login de teste, que tem senha, também entra no limite")
  void loginDeTesteContaNoLimite() {
    TestBrowser browser = new TestBrowser(port);
    String errada = CredencialDeTeste.json(CredencialDeTeste.EMAIL, "errada");
    assertThat(browser.post("/api/auth/test-login", errada).statusCode()).isEqualTo(401);
    assertThat(browser.post("/api/auth/test-login", errada).statusCode()).isEqualTo(401);

    assertThat(browser.post("/api/auth/test-login", CredencialDeTeste.json()).statusCode())
        .isEqualTo(429);
    assertThat(browser.cookies).doesNotContainKey(TestBrowser.SESSAO);
  }
}
