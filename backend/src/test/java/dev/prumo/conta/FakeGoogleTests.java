package dev.prumo.conta;

import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.sun.net.httpserver.HttpServer;
import java.io.IOException;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

/** O apoio de login precisa dizer o que recebeu quando o início falha. */
class FakeGoogleTests {

  @Test
  @DisplayName("início de login sem Location falha mostrando status e corpo da resposta")
  void falhaComDiagnostico() throws IOException {
    HttpServer outroPrograma = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
    outroPrograma.createContext(
        "/",
        exchange -> {
          byte[] corpo = "resposta de outro programa".getBytes(StandardCharsets.UTF_8);
          exchange.sendResponseHeaders(503, corpo.length);
          exchange.getResponseBody().write(corpo);
          exchange.close();
        });
    outroPrograma.start();
    try {
      TestBrowser browser = new TestBrowser(outroPrograma.getAddress().getPort());

      assertThatThrownBy(() -> FakeGoogle.INSTANCE.start(browser))
          .hasMessageContaining("503")
          .hasMessageContaining("resposta de outro programa");
    } finally {
      outroPrograma.stop(0);
    }
  }
}
