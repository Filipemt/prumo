package dev.prumo.agenda.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.sun.net.httpserver.HttpServer;
import dev.prumo.agenda.config.EnderecoDaAgenda;
import dev.prumo.conta.service.UsoDaAgendaException;
import java.io.IOException;
import java.net.InetSocketAddress;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.ZonedDateTime;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;

@ExtendWith(OutputCaptureExtension.class)
class GoogleCalendarioLogTest {

  @Test
  void paginacaoSemFimViraAvisoSemDados(CapturedOutput saida) throws IOException {
    HttpServer servidor = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
    servidor.createContext(
        "/",
        pedido -> {
          byte[] corpo = "{\"nextPageToken\":\"mais\"}".getBytes(StandardCharsets.UTF_8);
          pedido.getResponseHeaders().add("Content-Type", "application/json");
          pedido.sendResponseHeaders(200, corpo.length);
          pedido.getResponseBody().write(corpo);
          pedido.close();
        });
    servidor.start();
    try {
      var google =
          new GoogleCalendario(
              new EnderecoDaAgenda(
                  URI.create("http://127.0.0.1:" + servidor.getAddress().getPort()),
                  Duration.ofSeconds(2),
                  Duration.ofSeconds(2)));
      var agora = ZonedDateTime.parse("2027-01-03T00:00:00-03:00");

      assertThatThrownBy(() -> google.listar("token-sigiloso", agora, agora.plusDays(1), true))
          .isInstanceOf(UsoDaAgendaException.class);
    } finally {
      servidor.stop(0);
    }

    assertThat(saida)
        .contains("WARN", "Falha ao usar o Google Agenda (páginas demais)")
        .doesNotContain("token-sigiloso");
  }
}
