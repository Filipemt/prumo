package dev.prumo.tarefas;

import static dev.prumo.conta.FakeGoogle.conta;
import static org.assertj.core.api.Assertions.assertThat;

import dev.prumo.RelogioDeTeste;
import dev.prumo.TestcontainersConfiguration;
import dev.prumo.conta.FakeGoogle;
import dev.prumo.conta.FakeGoogleConfiguration;
import dev.prumo.conta.TestBrowser;
import java.net.http.HttpResponse;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.stream.Collectors;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.simple.JdbcClient;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/** API real, PostgreSQL real e sessão de pessoa fictícia. O relógio começa em 22/12/2026. */
@SpringBootTest(
    webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
    properties = {
      "prumo.auth.google.client-id=cliente-de-teste",
      "prumo.auth.google.client-secret=segredo-de-teste",
      "prumo.auth.allowed-emails=dona@example.com,outra@example.com",
      "prumo.auth.login-limit.max=10000",
      // Contexto próprio, e com ele um banco próprio: cada área apaga só as suas tabelas, e dados
      // de outra no mesmo banco impediriam apagar os usuários conforme a ordem das classes.
      "prumo.teste.banco=tarefas"
    })
@Import({
  TestcontainersConfiguration.class,
  FakeGoogleConfiguration.class,
  RelogioDeTeste.Configuracao.class
})
abstract class TesteDeTarefas {

  static final String TAREFAS = "/api/tarefas";
  static final String ONTEM = "2026-12-21";
  static final String HOJE = "2026-12-22";
  static final String AMANHA = "2026-12-23";

  private static final JsonMapper JSON = JsonMapper.builder().build();

  @LocalServerPort int port;
  @Autowired JdbcClient jdbc;
  @Autowired RelogioDeTeste relogio;

  TestBrowser dona;

  @BeforeEach
  void comecaDoZero() {
    relogio.reiniciar();
    jdbc.sql("delete from conclusao").update();
    jdbc.sql("delete from tarefa").update();
    jdbc.sql("delete from spring_session").update();
    jdbc.sql("delete from usuario").update();
    dona = entrar("dona@example.com");
  }

  TestBrowser entrar(String email) {
    TestBrowser browser = new TestBrowser(port);
    FakeGoogle.INSTANCE.login(browser, conta(email, "Pessoa Fictícia"));
    assertThat(browser.get("/api/auth/me").statusCode()).isEqualTo(200);
    return browser;
  }

  /** Meio-dia em São Paulo do dia informado. */
  void irPara(String dia) {
    relogio.acertar(dia + "T15:00:00Z");
  }

  static String corpo(String tipo, String titulo, String prazo) {
    return JSON.writeValueAsString(new Pedido(tipo, titulo, prazo));
  }

  private record Pedido(String tipo, String titulo, String prazo) {}

  long criar(String tipo, String titulo, String prazo) {
    HttpResponse<String> resposta = dona.post(TAREFAS, corpo(tipo, titulo, prazo));
    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(201);
    return json(resposta).get("id").asLong();
  }

  long diaria(String titulo) {
    return criar("DIARIA", titulo, null);
  }

  long avulsa(String titulo, String prazo) {
    return criar("AVULSA", titulo, prazo);
  }

  HttpResponse<String> editar(TestBrowser browser, long id, String titulo, String prazo) {
    return escrever(browser, "PUT", TAREFAS + "/" + id, corpo(null, titulo, prazo));
  }

  HttpResponse<String> remover(TestBrowser browser, long id) {
    return escrever(browser, "DELETE", TAREFAS + "/" + id, null);
  }

  HttpResponse<String> marcar(TestBrowser browser, long id, String dia) {
    return escrever(browser, "PUT", TAREFAS + "/" + id + "/conclusoes/" + dia, null);
  }

  HttpResponse<String> desmarcar(TestBrowser browser, long id, String dia) {
    return escrever(browser, "DELETE", TAREFAS + "/" + id + "/conclusoes/" + dia, null);
  }

  HttpResponse<String> reordenar(TestBrowser browser, String tipo, Long... ids) {
    String lista = Arrays.stream(ids).map(String::valueOf).collect(Collectors.joining(","));
    return escrever(
        browser,
        "PUT",
        TAREFAS + "/ordem",
        "{\"tipo\":\"%s\",\"ids\":[%s]}".formatted(tipo, lista));
  }

  static HttpResponse<String> escrever(
      TestBrowser browser, String metodo, String caminho, String corpo) {
    browser.get("/api/auth/me");
    return browser.send(metodo, caminho, corpo, "X-XSRF-TOKEN", browser.cookie("XSRF-TOKEN"));
  }

  static JsonNode json(HttpResponse<String> resposta) {
    return JSON.readTree(resposta.body());
  }

  JsonNode doDia(TestBrowser browser) {
    HttpResponse<String> resposta = browser.get(TAREFAS);
    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(200);
    return json(resposta);
  }

  /** Os títulos da seção ("diarias" ou "avulsas") na ordem da resposta. */
  List<String> titulos(String secao) {
    List<String> titulos = new ArrayList<>();
    doDia(dona).get(secao).forEach(tarefa -> titulos.add(tarefa.get("titulo").asString()));
    return titulos;
  }

  boolean concluida(long id) {
    for (String secao : List.of("diarias", "avulsas")) {
      for (JsonNode tarefa : doDia(dona).get(secao)) {
        if (tarefa.get("id").asLong() == id) {
          return tarefa.get("concluida").asBoolean();
        }
      }
    }
    throw new AssertionError("A tarefa " + id + " não está nas de hoje.");
  }

  /** As conclusões gravadas, como "dia título", em ordem de dia. */
  List<String> conclusoes(long id) {
    return jdbc.sql("select dia || ' ' || titulo from conclusao where tarefa_id = ? order by dia")
        .param(id)
        .query(String.class)
        .list();
  }

  long gravadas() {
    return jdbc.sql("select count(*) from tarefa").query(Long.class).single();
  }
}
