package dev.prumo.financas;

import static dev.prumo.conta.FakeGoogle.conta;
import static org.assertj.core.api.Assertions.assertThat;

import dev.prumo.RelogioDeTeste;
import dev.prumo.TestcontainersConfiguration;
import dev.prumo.conta.FakeGoogle;
import dev.prumo.conta.FakeGoogleConfiguration;
import dev.prumo.conta.TestBrowser;
import java.net.http.HttpResponse;
import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.simple.JdbcClient;
import tools.jackson.databind.DeserializationFeature;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/** API real, PostgreSQL real e duas pessoas com sessão; os dados são fictícios. */
@SpringBootTest(
    webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
    properties = {
      "prumo.auth.google.client-id=cliente-de-teste",
      "prumo.auth.google.client-secret=segredo-de-teste",
      "prumo.auth.allowed-emails=dona@example.com,outra@example.com",
      "prumo.auth.login-limit.max=10000"
    })
@Import({
  TestcontainersConfiguration.class,
  FakeGoogleConfiguration.class,
  RelogioDeTeste.Configuracao.class
})
abstract class TesteDeFinancas {

  static final String LANCAMENTOS = "/api/financas/lancamentos";

  private static final JsonMapper JSON =
      JsonMapper.builder().enable(DeserializationFeature.USE_BIG_DECIMAL_FOR_FLOATS).build();

  @LocalServerPort int port;
  @Autowired JdbcClient jdbc;
  @Autowired RelogioDeTeste relogio;

  TestBrowser dona;

  @BeforeEach
  void comecaDoZero() {
    relogio.reiniciar();
    jdbc.sql("delete from lancamento").update();
    jdbc.sql("delete from spring_session").update();
    jdbc.sql("delete from usuario").update();
    dona = entrar("dona@example.com");
  }

  /**
   * Daqui até o fim do teste, cada transação espera um segundo depois de conferida e antes de
   * confirmar: sem exclusão mútua, duas escritas simultâneas não se veem, em toda execução.
   */
  void atrasarCommit() {
    jdbc.sql(
            """
            create function atrasar_commit() returns trigger language plpgsql as
            $$ begin perform pg_sleep(1); return null; end $$
            """)
        .update();
    jdbc.sql(
            """
            create constraint trigger atraso_no_commit after insert or update or delete
            on lancamento deferrable initially deferred
            for each row execute function atrasar_commit()
            """)
        .update();
  }

  @AfterEach
  void removeAtraso() {
    jdbc.sql("drop trigger if exists atraso_no_commit on lancamento").update();
    jdbc.sql("drop function if exists atrasar_commit()").update();
  }

  TestBrowser entrar(String email) {
    TestBrowser browser = new TestBrowser(port);
    FakeGoogle.INSTANCE.login(browser, conta(email, "Pessoa Fictícia"));
    assertThat(browser.get("/api/auth/me").statusCode()).isEqualTo(200);
    return browser;
  }

  long categoria(String nome) {
    return jdbc.sql("select id from categoria where nome = ?")
        .param(nome)
        .query(Long.class)
        .single();
  }

  /** Corpo válido: gasto leva a categoria Mercado; os outros tipos vão sem categoria. */
  String corpo(String tipo, String valor, String data) {
    String categoria = tipo.equals("GASTO") ? Long.toString(categoria("Mercado")) : "null";
    return """
    {"tipo":"%s","valor":%s,"categoriaId":%s,"descricao":"item fictício","data":%s}
    """
        .formatted(tipo, valor, categoria, data == null ? "null" : "\"" + data + "\"");
  }

  /** Cria e devolve a resposta {lancamento, totais}, exigindo 201. */
  JsonNode criar(TestBrowser browser, String tipo, String valor, String data) {
    HttpResponse<String> resposta = browser.post(LANCAMENTOS, corpo(tipo, valor, data));
    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(201);
    return json(resposta);
  }

  long criarId(String tipo, String valor, String data) {
    return criar(dona, tipo, valor, data).get("lancamento").get("id").asLong();
  }

  HttpResponse<String> editar(TestBrowser browser, long id, String corpo) {
    return escrever(browser, "PUT", LANCAMENTOS + "/" + id, corpo);
  }

  HttpResponse<String> excluir(TestBrowser browser, long id) {
    return escrever(browser, "DELETE", LANCAMENTOS + "/" + id, null);
  }

  private static HttpResponse<String> escrever(
      TestBrowser browser, String metodo, String caminho, String corpo) {
    browser.get("/api/auth/me");
    return browser.send(metodo, caminho, corpo, "X-XSRF-TOKEN", browser.cookie("XSRF-TOKEN"));
  }

  static JsonNode json(HttpResponse<String> resposta) {
    return JSON.readTree(resposta.body());
  }

  static void assertTotais(JsonNode totais, String saldo, String investido, String gastoDoMes) {
    assertThat(totais.get("saldo").decimalValue()).isEqualByComparingTo(saldo);
    assertThat(totais.get("saldoInvestido").decimalValue()).isEqualByComparingTo(investido);
    assertThat(totais.get("gastoDoMes").decimalValue()).isEqualByComparingTo(gastoDoMes);
  }

  List<Long> idsListados(TestBrowser browser, String consulta) {
    HttpResponse<String> resposta = browser.get(LANCAMENTOS + "?" + consulta);
    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(200);
    List<Long> ids = new ArrayList<>();
    json(resposta).get("itens").forEach(item -> ids.add(item.get("id").asLong()));
    return ids;
  }

  long gravados() {
    return jdbc.sql("select count(*) from lancamento").query(Long.class).single();
  }
}
