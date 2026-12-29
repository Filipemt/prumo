package dev.prumo.comum;

import static dev.prumo.conta.FakeGoogle.conta;
import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.params.provider.Arguments.arguments;

import dev.prumo.TestcontainersConfiguration;
import dev.prumo.conta.FakeGoogle;
import dev.prumo.conta.FakeGoogleConfiguration;
import dev.prumo.conta.TestBrowser;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.net.Socket;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.sql.SQLException;
import java.util.stream.Stream;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

@SpringBootTest(
    webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
    properties = {
      "prumo.auth.google.client-id=cliente-de-teste",
      "prumo.auth.google.client-secret=segredo-de-teste",
      "prumo.auth.allowed-emails=dona@example.com"
    })
@Import({
  TestcontainersConfiguration.class,
  FakeGoogleConfiguration.class,
  LogDeErroInesperadoTests.Quebrado.class
})
@ExtendWith(OutputCaptureExtension.class)
class LogDeErroInesperadoTests {

  @LocalServerPort private int port;

  private TestBrowser browser;

  @RestController
  static class RotaQuebrada {

    @GetMapping("/api/teste/quebra/{nome}")
    void quebrar(@PathVariable String nome) {
      var banco = new SQLException("Detail: Key (titulo)=(Titulo sigiloso) exists.", "23505");
      var falha = new IllegalStateException("insert into tarefa values ('" + nome + "')", banco);
      falha.addSuppressed(new IllegalArgumentException("Valor sigiloso 1234,56"));
      throw falha;
    }

    /** Quebra depois de parte da resposta já ter saído. */
    @GetMapping("/api/teste/quebra-no-meio")
    void quebrarNoMeio(HttpServletResponse resposta) throws IOException {
      resposta.getWriter().write("começo");
      resposta.flushBuffer();
      throw new IllegalStateException("Titulo sigiloso");
    }
  }

  @TestConfiguration(proxyBeanMethods = false)
  static class Quebrado {
    @Bean
    RotaQuebrada rotaQuebrada() {
      return new RotaQuebrada();
    }
  }

  @BeforeEach
  void entrar() {
    browser = new TestBrowser(port);
    FakeGoogle.INSTANCE.login(browser, conta("dona@example.com", "Dona Teste"));
  }

  @Test
  @DisplayName("Erro inesperado vai uma vez para o log, com a pilha e sem as mensagens")
  void erroInesperado(CapturedOutput saida) {
    HttpResponse<String> resposta = browser.get("/api/teste/quebra/entrada-sigilosa");

    assertThat(resposta.statusCode()).isEqualTo(500);
    // O corpo é o padrão do servidor, que repete o endereço pedido.
    assertThat(resposta.body()).doesNotContain("Titulo", "1234,56", "IllegalState", "at dev.prumo");
    assertThat(saida.getAll().lines().filter(linha -> linha.contains(" ERROR "))).hasSize(1);
    assertThat(saida)
        .contains(
            "Falha ao atender o pedido de uma rota desconhecida: erro interno (500, ",
            "java.lang.IllegalStateException",
            "Caused by: java.sql.SQLException (SQLState 23505)",
            "at dev.prumo.comum.LogDeErroInesperadoTests$RotaQuebrada.quebrar")
        .doesNotContain("sigilos", "1234,56", "insert into");
  }

  static Stream<Arguments> requisicoesInvalidas() {
    String formulario = "Content-Type: application/x-www-form-urlencoded\r\n";
    String muitos = "a=1&".repeat(1100);
    return Stream.of(
        arguments(
            "parâmetro mal codificado na URL",
            "GET /api/auth/callback/google?code=%zz-sigiloso&state=a HTTP/1.1\r\n",
            ""),
        arguments(
            "parâmetros demais",
            "GET /api/auth/callback/google?" + muitos + "z=sigiloso HTTP/1.1\r\n",
            ""),
        arguments(
            "formulário mal codificado",
            "POST /api/auth/logout HTTP/1.1\r\n" + formulario + "Content-Length: 12\r\n",
            "a=%zz-sigilo"),
        arguments(
            "formulário truncado",
            "PUT /api/tarefas/1 HTTP/1.1\r\n" + formulario + "Content-Length: 100\r\n",
            "a=sigiloso"));
  }

  @ParameterizedTest(name = "{0} continua 400, sem ERROR")
  @MethodSource("requisicoesInvalidas")
  void erroDoCliente(String caso, String cabecalho, String corpo, CapturedOutput saida)
      throws IOException {
    String resposta = enviar(cabecalho, corpo);

    assertThat(resposta).startsWith("HTTP/1.1 400");
    assertThat(saida).doesNotContain(" ERROR ", "sigilo");
  }

  @Test
  @DisplayName("Com a resposta pela metade, a conexão é interrompida e a mensagem não vaza")
  void respostaPelaMetade(CapturedOutput saida) throws IOException {
    String sessao = TestBrowser.SESSAO + "=" + browser.cookie(TestBrowser.SESSAO);

    String resposta =
        enviar("GET /api/teste/quebra-no-meio HTTP/1.1\r\nCookie: " + sessao + "\r\n", "");

    // Sem o bloco final, o cliente sabe que a resposta não está inteira.
    assertThat(resposta).startsWith("HTTP/1.1 200").doesNotEndWith("0\r\n\r\n");
    assertThat(saida)
        .contains("Falha ao atender o pedido de uma rota desconhecida", "Resposta interrompida.")
        .doesNotContain("sigiloso", "sendError");
  }

  static Stream<Arguments> requisicoesInvalidasComSessao() {
    return Stream.of(
        arguments("consulta mal codificada", "GET", "?tamanho=%zz-sigiloso", ""),
        arguments("parâmetros demais", "GET", "?" + "a=1&".repeat(1100) + "z=sigiloso", ""),
        arguments("formulário mal codificado", "POST", "", "a=%zz-sigilo"));
  }

  @ParameterizedTest(name = "com sessão, {0} continua 400, sem ERROR")
  @MethodSource("requisicoesInvalidasComSessao")
  void erroDoClienteComSessao(
      String caso, String metodo, String consulta, String corpo, CapturedOutput saida)
      throws IOException {
    browser.get("/api/auth/me");
    String csrf = browser.cookie("XSRF-TOKEN");
    String rota = metodo.equals("GET") ? "/api/tarefas/historico" : "/api/tarefas";
    String cabecalho =
        metodo
            + " "
            + rota
            + consulta
            + " HTTP/1.1\r\n"
            + "Cookie: "
            + TestBrowser.SESSAO
            + "="
            + browser.cookie(TestBrowser.SESSAO)
            + "; XSRF-TOKEN="
            + csrf
            + "\r\n"
            + "X-XSRF-TOKEN: "
            + csrf
            + "\r\n"
            + "Content-Type: application/x-www-form-urlencoded\r\n"
            + "Content-Length: "
            + corpo.length()
            + "\r\n";

    String resposta = enviar(cabecalho, corpo);

    assertThat(resposta).startsWith("HTTP/1.1 400");
    assertThat(saida).doesNotContain(" ERROR ", "sigilo");
  }

  /** Socket cru: o cliente HTTP do Java não manda pedido mal formado. */
  private String enviar(String cabecalho, String corpo) throws IOException {
    try (var socket = new Socket("127.0.0.1", port)) {
      socket.setSoTimeout(10_000);
      String pedido = cabecalho + "Host: localhost\r\nConnection: close\r\n\r\n" + corpo;
      socket.getOutputStream().write(pedido.getBytes(StandardCharsets.UTF_8));
      socket.shutdownOutput();
      return new String(socket.getInputStream().readAllBytes(), StandardCharsets.UTF_8);
    }
  }
}
