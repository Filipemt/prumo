package dev.prumo.comum;

import static dev.prumo.conta.FakeGoogle.conta;
import static org.assertj.core.api.Assertions.assertThat;

import dev.prumo.LinhasDoLog;
import dev.prumo.LinhasDoLog.Linha;
import dev.prumo.TestcontainersConfiguration;
import dev.prumo.conta.FakeGoogle;
import dev.prumo.conta.FakeGoogleConfiguration;
import dev.prumo.conta.TestBrowser;
import java.util.List;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Import;

@SpringBootTest(
    webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
    properties = {
      "prumo.auth.google.client-id=cliente-de-teste",
      "prumo.auth.google.client-secret=segredo-de-teste",
      "prumo.auth.allowed-emails=dona@example.com",
      "prumo.auth.login-limit.max=1000"
    })
@Import({TestcontainersConfiguration.class, FakeGoogleConfiguration.class})
@ExtendWith(OutputCaptureExtension.class)
class LogDeRequisicaoTests {

  @LocalServerPort private int port;

  @Test
  @DisplayName("Cada pedido tem uma linha na chegada e uma no fim, com o mesmo código")
  void chegadaEResultado(CapturedOutput saida) {
    TestBrowser browser = new TestBrowser(port);
    int inicio = saida.getAll().length();

    browser.get("/api/auth/me?filtro=sigiloso");
    browser.get("/api/auth/me");

    List<Linha> linhas = LinhasDoLog.desde(saida, inicio);
    assertThat(linhas)
        .extracting(Linha::texto)
        .containsExactly(
            "INFO Recebido pedido para consultar o usuário da sessão (GET /api/auth/me)",
            "WARN Não foi possível consultar o usuário da sessão: não autenticado (401, N ms)",
            "INFO Recebido pedido para consultar o usuário da sessão (GET /api/auth/me)",
            "WARN Não foi possível consultar o usuário da sessão: não autenticado (401, N ms)");
    assertThat(linhas.get(0).codigo()).matches("[0-9a-f]{6}").isEqualTo(linhas.get(1).codigo());
    assertThat(linhas.get(2).codigo()).isEqualTo(linhas.get(3).codigo());
    assertThat(linhas.get(0).codigo()).isNotEqualTo(linhas.get(2).codigo());
  }

  @Test
  @DisplayName("As demais linhas do pedido levam o mesmo código")
  void codigoNasDemaisLinhas(CapturedOutput saida) {
    TestBrowser browser = new TestBrowser(port);
    browser.get("/api/auth/login/google");
    int inicio = saida.getAll().length();

    FakeGoogle.INSTANCE.login(browser, conta("dona@example.com", "Dona Sigilosa"));

    List<Linha> linhas = LinhasDoLog.desde(saida, inicio);
    Linha aceito =
        linhas.stream()
            .filter(l -> l.mensagem().startsWith("Login com Google aceito"))
            .findFirst()
            .orElseThrow();
    assertThat(linhas)
        .filteredOn(l -> l.codigo().equals(aceito.codigo()))
        .extracting(Linha::texto)
        .contains(
            "INFO Recebido pedido para concluir o login com Google "
                + "(GET /api/auth/callback/{provedor})",
            "INFO Login com Google concluído com sucesso (302, N ms)");
  }

  @Test
  @DisplayName("O redirecionamento de um login que falhou não é sucesso")
  void loginRecusado(CapturedOutput saida) {
    TestBrowser browser = new TestBrowser(port);
    int inicio = saida.getAll().length();

    FakeGoogle.INSTANCE.login(browser, conta("intruso@example.com", "Intruso"));

    assertThat(LinhasDoLog.resultados(saida, inicio))
        .contains("WARN Não foi possível concluir o login com Google: sem permissão (302, N ms)")
        .doesNotContain("INFO Login com Google concluído com sucesso (302, N ms)");
  }

  @Test
  @DisplayName("Rota desconhecida tem texto genérico, sem o caminho nem o método recebidos")
  void rotaDesconhecida(CapturedOutput saida) {
    TestBrowser browser = new TestBrowser(port);
    int inicio = saida.getAll().length();

    browser.get("/api/caminho-sigiloso/123");

    assertThat(LinhasDoLog.desde(saida, inicio))
        .extracting(Linha::texto)
        .containsExactly(
            "INFO Recebido pedido para uma rota desconhecida",
            "WARN Não foi possível atender o pedido de uma rota desconhecida: "
                + "não autenticado (401, N ms)");
  }

  @Test
  @DisplayName("O health check não entra no log")
  void health(CapturedOutput saida) {
    TestBrowser browser = new TestBrowser(port);
    int inicio = saida.getAll().length();

    assertThat(browser.get("/api/health").statusCode()).isEqualTo(204);

    assertThat(LinhasDoLog.desde(saida, inicio)).isEmpty();
  }
}
