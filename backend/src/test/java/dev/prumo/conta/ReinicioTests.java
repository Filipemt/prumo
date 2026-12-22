package dev.prumo.conta;

import static org.assertj.core.api.Assertions.assertThat;

import dev.prumo.PrumoApplication;
import java.net.http.HttpResponse;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.boot.builder.SpringApplicationBuilder;
import org.springframework.context.ConfigurableApplicationContext;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.postgresql.PostgreSQLContainer;

@Testcontainers
class ReinicioTests {

  @Container
  private static final PostgreSQLContainer POSTGRES = new PostgreSQLContainer("postgres:18.7");

  @Test
  @DisplayName("CA7: a sessão continua válida depois que o backend reinicia")
  void sessaoSobreviveAoReinicio() {
    String cookie = entra();

    try (ConfigurableApplicationContext app = sobe("dona@example.com")) {
      assertThat(comCookie(app, cookie).get("/api/auth/me").statusCode()).isEqualTo(200);
    }
  }

  @Test
  @DisplayName("E-mail retirado da lista perde a sessão que já tinha")
  void emailRetiradoPerdeSessao() {
    String cookie = entra();

    try (ConfigurableApplicationContext app = sobe("outra@example.com")) {
      assertThat(comCookie(app, cookie).get("/api/auth/me").statusCode()).isEqualTo(401);
    }
    try (ConfigurableApplicationContext app = sobe("dona@example.com")) {
      assertThat(comCookie(app, cookie).get("/api/auth/me").statusCode()).isEqualTo(401);
    }
  }

  @Test
  @DisplayName("Com a lista de e-mails vazia, ninguém entra pelo Google")
  void listaVaziaNaoLiberaNinguem() {
    try (ConfigurableApplicationContext app = sobe("")) {
      TestBrowser browser = new TestBrowser(porta(app));

      HttpResponse<String> response =
          FakeGoogle.INSTANCE.login(browser, FakeGoogle.conta("dona@example.com", "Dona Teste"));

      assertThat(response.headers().firstValue("Location"))
          .contains("http://localhost:4200/entrar?erro=nao_autorizado");
      assertThat(browser.get("/api/auth/me").statusCode()).isEqualTo(401);
    }
  }

  private static String entra() {
    try (ConfigurableApplicationContext app = sobe("dona@example.com")) {
      TestBrowser browser = new TestBrowser(porta(app));
      FakeGoogle.INSTANCE.login(browser, FakeGoogle.conta("dona@example.com", "Dona Teste"));
      return browser.cookies.get(TestBrowser.SESSAO);
    }
  }

  private static TestBrowser comCookie(ConfigurableApplicationContext app, String cookie) {
    TestBrowser browser = new TestBrowser(porta(app));
    browser.cookies.put(TestBrowser.SESSAO, cookie);
    return browser;
  }

  private static int porta(ConfigurableApplicationContext app) {
    return app.getEnvironment().getRequiredProperty("local.server.port", Integer.class);
  }

  private static ConfigurableApplicationContext sobe(String emails) {
    return new SpringApplicationBuilder(PrumoApplication.class, FakeGoogleConfiguration.class)
        .run(
            "--server.port=0",
            "--spring.datasource.url=" + POSTGRES.getJdbcUrl(),
            "--spring.datasource.username=" + POSTGRES.getUsername(),
            "--spring.datasource.password=" + POSTGRES.getPassword(),
            "--prumo.auth.google.client-id=cliente-de-teste",
            "--prumo.auth.google.client-secret=segredo-de-teste",
            "--prumo.auth.allowed-emails=" + emails);
  }
}
