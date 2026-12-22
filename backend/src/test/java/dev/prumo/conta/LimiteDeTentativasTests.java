package dev.prumo.conta;

import static org.assertj.core.api.Assertions.assertThat;

import dev.prumo.TestcontainersConfiguration;
import java.net.http.HttpResponse;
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
      "prumo.auth.login-limit.max=3"
    })
@Import(TestcontainersConfiguration.class)
class LimiteDeTentativasTests {

  @LocalServerPort private int port;

  @Test
  @DisplayName("CA10: atingido o limite, as próximas tentativas recebem 429")
  void limiteDeTentativas() {
    TestBrowser browser = new TestBrowser(port);
    assertThat(browser.get("/api/auth/login/google").statusCode()).isEqualTo(302);
    assertThat(browser.get("/api/auth/callback/google?code=a&state=b").statusCode()).isEqualTo(302);
    assertThat(browser.get("/api/auth/login/google").statusCode()).isEqualTo(302);

    HttpResponse<String> api =
        browser.get("/api/auth/login/google", "X-Forwarded-For", "203.0.113.7");
    HttpResponse<String> navegacao =
        new TestBrowser(port)
            .get(
                "/api/auth/callback/google?code=a&state=b",
                "Accept",
                "text/html",
                "Forwarded",
                "for=203.0.113.8");

    assertThat(api.statusCode()).isEqualTo(429);
    assertThat(api.body()).contains("\"status\":429");
    assertThat(api.headers().firstValue("Retry-After"))
        .hasValueSatisfying(s -> assertThat(Long.parseLong(s)).isBetween(1L, 300L));
    assertThat(navegacao.statusCode()).isEqualTo(429);
    assertThat(navegacao.body()).contains("url=http://localhost:4200/entrar?erro=limite");
    assertThat(browser.get("/api/auth/me").statusCode()).isEqualTo(401);
  }
}
