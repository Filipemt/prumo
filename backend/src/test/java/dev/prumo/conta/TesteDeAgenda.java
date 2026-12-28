package dev.prumo.conta;

import static dev.prumo.conta.FakeGoogle.conta;

import dev.prumo.RelogioDeTeste;
import dev.prumo.TestcontainersConfiguration;
import dev.prumo.conta.AgendaSimulada.Consentimento;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.simple.JdbcClient;

/** Base dos testes da conexão: contas fictícias, Google simulado e banco real. */
@SpringBootTest(
    webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
    properties = {
      "prumo.auth.google.client-id=cliente-de-teste",
      "prumo.auth.google.client-secret=segredo-de-teste",
      "prumo.auth.allowed-emails=dona@example.com, outra@example.com",
      "prumo.auth.login-limit.max=1000",
      // Chave só de teste: 32 bytes zerados.
      "prumo.agenda.token-key=AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA="
    })
@Import({
  TestcontainersConfiguration.class,
  FakeGoogleConfiguration.class,
  RelogioDeTeste.Configuracao.class
})
abstract class TesteDeAgenda {

  static final String DONA = "dona@example.com";
  static final String RESULTADO = "http://localhost:4200/agenda?conexao=";

  final AgendaSimulada google = FakeGoogle.INSTANCE.agenda;

  @LocalServerPort int port;
  @Autowired JdbcClient jdbc;
  @Autowired RelogioDeTeste relogio;

  TestBrowser browser;

  @BeforeEach
  void preparar() {
    jdbc.sql("delete from conexao_google_agenda").update();
    jdbc.sql("delete from spring_session").update();
    jdbc.sql("delete from usuario").update();
    google.reiniciar();
    relogio.reiniciar();
    browser = entrar(DONA);
  }

  TestBrowser entrar(String email) {
    TestBrowser navegador = new TestBrowser(port);
    FakeGoogle.INSTANCE.login(navegador, conta(email, "Pessoa Fictícia"));
    return navegador;
  }

  /** Clica em conectar e devolve os parâmetros do pedido levado ao Google. */
  static Map<String, String> pedirConexao(TestBrowser navegador) {
    String destino = destino(navegador.get("/api/conta/agenda/conectar", "Accept", "text/html"));
    return FakeGoogle.parse(destino.substring(destino.indexOf('?') + 1));
  }

  static String destino(HttpResponse<String> resposta) {
    return resposta
        .headers()
        .firstValue("Location")
        .orElseThrow(() -> new AssertionError("Sem redirecionamento: " + resposta.statusCode()));
  }

  HttpResponse<String> conectar(TestBrowser navegador, Consentimento consentimento) {
    Map<String, String> pedido = pedirConexao(navegador);
    String codigo = google.consentir(pedido, consentimento);
    return navegador.get(retorno("code=" + codigo, pedido.get("state")));
  }

  static String retorno(String query, String state) {
    return "/api/conta/agenda/retorno?" + query + "&state=" + state;
  }

  static String situacao(TestBrowser navegador) {
    return navegador.get("/api/conta/agenda").body();
  }

  static String situacaoEsperada(String situacao) {
    return "{\"situacao\":\"" + situacao + "\"}";
  }

  long conexoes() {
    return jdbc.sql("select count(*) from conexao_google_agenda").query(Long.class).single();
  }

  /** Tudo o que o banco guarda sobre a conexão e a sessão, lido como texto. */
  String gravado() {
    List<byte[]> bytes =
        jdbc.sql(
                "select refresh_token from conexao_google_agenda"
                    + " union all select access_token from conexao_google_agenda"
                    + " union all select attribute_bytes from spring_session_attributes")
            .query(byte[].class)
            .list();
    return bytes.stream()
        .map(valor -> valor == null ? "" : new String(valor, StandardCharsets.ISO_8859_1))
        .reduce("", String::concat);
  }
}
