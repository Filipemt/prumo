package dev.prumo;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.simple.JdbcClient;

/** O endereço que o agendador externo chama para o serviço não hibernar. */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import(TestcontainersConfiguration.class)
class HealthTests {

  @LocalServerPort private int port;
  @Autowired private JdbcClient jdbc;

  @Test
  @DisplayName("Sem login, /api/health responde 204 sem corpo e sem abrir sessão")
  void respondeSemLogin() throws IOException, InterruptedException {
    HttpResponse<String> response = get("/api/health");

    assertThat(response.statusCode()).isEqualTo(204);
    assertThat(response.body()).isEmpty();
    assertThat(response.headers().allValues("Set-Cookie"))
        .noneMatch(cookie -> cookie.startsWith("PRUMO_SESSION="));
    assertThat(jdbc.sql("select count(*) from spring_session").query(Long.class).single()).isZero();
  }

  @Test
  @DisplayName("Liberar /api/health não libera os caminhos abaixo dele")
  void vizinhosContinuamExigindoLogin() throws IOException, InterruptedException {
    assertThat(get("/api/health/detalhes").statusCode()).isEqualTo(401);
  }

  private HttpResponse<String> get(String path) throws IOException, InterruptedException {
    try (HttpClient client = HttpClient.newHttpClient()) {
      return client.send(
          HttpRequest.newBuilder(URI.create("http://localhost:" + port + path)).build(),
          HttpResponse.BodyHandlers.ofString());
    }
  }
}
