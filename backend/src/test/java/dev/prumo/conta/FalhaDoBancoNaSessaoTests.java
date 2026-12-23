package dev.prumo.conta;

import static org.assertj.core.api.Assertions.assertThat;

import dev.prumo.TestcontainersConfiguration;
import java.net.http.HttpResponse;
import java.time.Instant;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.CannotGetJdbcConnectionException;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.testcontainers.postgresql.PostgreSQLContainer;

@SpringBootTest(
    webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
    properties = {
      "prumo.auth.google.client-id=cliente-de-teste",
      "prumo.auth.google.client-secret=segredo-de-teste",
      "prumo.auth.allowed-emails=dona@example.com",
      "spring.datasource.hikari.connection-init-sql=set lock_timeout = '1s'",
      "spring.datasource.hikari.connection-timeout=2000"
    })
@Import({TestcontainersConfiguration.class, FakeGoogleConfiguration.class})
class FalhaDoBancoNaSessaoTests {

  @LocalServerPort private int port;
  @Autowired private JdbcClient jdbc;
  @Autowired private PostgreSQLContainer postgres;

  @ParameterizedTest
  @EnumSource
  @DisplayName("CA4: falha do banco ao ler a sessão não a invalida nem a apaga")
  void falhaDoBanco(FalhaDoBanco falha) throws Exception {
    jdbc.sql("delete from spring_session").update();
    TestBrowser browser = new TestBrowser(port);
    FakeGoogle.INSTANCE.login(browser, FakeGoogle.conta("dona@example.com", "Dona Teste"));
    assertThat(browser.get("/api/auth/me").statusCode()).isEqualTo(200);
    String cookie = browser.cookies.get(TestBrowser.SESSAO);

    HttpResponse<String> consulta;
    HttpResponse<String> saida;
    try (var emFalha = falha.provocar(postgres)) {
      consulta = browser.get("/api/auth/me");
      saida = browser.post("/api/auth/logout", null);
    }
    esperarPool();

    assertThat(consulta.statusCode()).isEqualTo(500);
    assertThat(saida.statusCode()).isEqualTo(500);
    assertThat(browser.cookies.get(TestBrowser.SESSAO)).isEqualTo(cookie);
    assertThat(
            jdbc.sql("select count(*) from spring_session_attributes").query(Long.class).single())
        .isOne();
    assertThat(browser.get("/api/auth/me").statusCode()).isEqualTo(200);
  }

  /** Depois de recusar conexões, o pool leva alguns segundos para voltar a abri-las. */
  private void esperarPool() throws InterruptedException {
    Instant limite = Instant.now().plusSeconds(30);
    while (true) {
      try {
        jdbc.sql("select 1").query(Integer.class).single();
        return;
      } catch (CannotGetJdbcConnectionException e) {
        if (Instant.now().isAfter(limite)) {
          throw e;
        }
        Thread.sleep(200);
      }
    }
  }
}
