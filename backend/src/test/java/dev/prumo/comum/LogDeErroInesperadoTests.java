package dev.prumo.comum;

import static dev.prumo.conta.FakeGoogle.conta;
import static org.assertj.core.api.Assertions.assertThat;

import dev.prumo.TestcontainersConfiguration;
import dev.prumo.conta.FakeGoogle;
import dev.prumo.conta.FakeGoogleConfiguration;
import dev.prumo.conta.TestBrowser;
import java.net.http.HttpResponse;
import java.sql.SQLException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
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

  /** Uma rota que quebra como um erro de banco, com dados na mensagem de cada causa. */
  @RestController
  static class RotaQuebrada {

    @GetMapping("/api/teste/quebra/{nome}")
    void quebrar(@PathVariable String nome) {
      var banco = new SQLException("Detail: Key (titulo)=(Titulo sigiloso) exists.", "23505");
      var falha = new IllegalStateException("insert into tarefa values ('" + nome + "')", banco);
      falha.addSuppressed(new IllegalArgumentException("Valor sigiloso 1234,56"));
      throw falha;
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
            "Erro inesperado em GET /api/teste/quebra/{nome}",
            "java.lang.IllegalStateException",
            "Caused by: java.sql.SQLException (SQLState 23505)",
            "at dev.prumo.comum.LogDeErroInesperadoTests$RotaQuebrada.quebrar")
        .doesNotContain("sigilos", "1234,56", "insert into");
  }
}
