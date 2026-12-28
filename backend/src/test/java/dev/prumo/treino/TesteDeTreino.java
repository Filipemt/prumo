package dev.prumo.treino;

import static dev.prumo.conta.FakeGoogle.conta;
import static org.assertj.core.api.Assertions.assertThat;

import dev.prumo.TestcontainersConfiguration;
import dev.prumo.conta.FakeGoogle;
import dev.prumo.conta.FakeGoogleConfiguration;
import dev.prumo.conta.TestBrowser;
import java.net.http.HttpResponse;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.simple.JdbcClient;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/** API real, PostgreSQL real e sessão de pessoa fictícia. */
@SpringBootTest(
    webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
    properties = {
      "prumo.auth.google.client-id=cliente-de-teste",
      "prumo.auth.google.client-secret=segredo-de-teste",
      "prumo.auth.allowed-emails=dona@example.com,outra@example.com",
      "prumo.auth.login-limit.max=10000",
      // Banco próprio: cada área apaga só as suas tabelas.
      "prumo.teste.banco=treino"
    })
@Import({TestcontainersConfiguration.class, FakeGoogleConfiguration.class})
abstract class TesteDeTreino {

  static final String FICHAS = "/api/treino/fichas";
  static final String SEMANA = "/api/treino/semana";
  static final String EXERCICIOS = "/api/treino/exercicios";

  private static final JsonMapper JSON = JsonMapper.builder().build();

  @LocalServerPort int port;
  @Autowired JdbcClient jdbc;

  TestBrowser dona;

  @BeforeEach
  void comecaDoZero() {
    Stream.of(
            "sessao_exercicio",
            "sessao_treino",
            "plano_semana",
            "ficha_exercicio",
            "ficha",
            "exercicio",
            "spring_session",
            "usuario")
        .forEach(tabela -> jdbc.sql("delete from " + tabela).update());
    dona = entrar("dona@example.com");
  }

  TestBrowser entrar(String email) {
    TestBrowser browser = new TestBrowser(port);
    FakeGoogle.INSTANCE.login(browser, conta(email, "Pessoa Fictícia"));
    assertThat(browser.get("/api/auth/me").statusCode()).isEqualTo(200);
    return browser;
  }

  static String texto(String valor) {
    return JSON.writeValueAsString(valor);
  }

  static String exercicio(String nome) {
    return exercicio(nome, 3, 12, 60, false);
  }

  static String exercicio(
      String nome, Object series, Object repeticoes, Object descanso, Object pesoDoCorpo) {
    return "{\"nome\":%s,\"series\":%s,\"repeticoes\":%s,\"descansoSegundos\":%s,\"pesoDoCorpo\":%s}"
        .formatted(texto(nome), series, repeticoes, descanso, pesoDoCorpo);
  }

  static String ficha(String nome, String descricao, String... exercicios) {
    return "{\"nome\":%s,\"descricao\":%s,\"exercicios\":[%s]}"
        .formatted(texto(nome), texto(descricao), String.join(",", exercicios));
  }

  long criar(String nome, String... exercicios) {
    HttpResponse<String> resposta = dona.post(FICHAS, ficha(nome, null, exercicios));
    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(201);
    return json(resposta).get("id").asLong();
  }

  static HttpResponse<String> escrever(
      TestBrowser browser, String metodo, String caminho, String corpo) {
    browser.get("/api/auth/me");
    return browser.send(metodo, caminho, corpo, "X-XSRF-TOKEN", browser.cookie("XSRF-TOKEN"));
  }

  HttpResponse<String> editar(TestBrowser browser, long id, String corpo) {
    return escrever(browser, "PUT", FICHAS + "/" + id, corpo);
  }

  HttpResponse<String> excluir(TestBrowser browser, long id) {
    return escrever(browser, "DELETE", FICHAS + "/" + id, null);
  }

  HttpResponse<String> escolher(TestBrowser browser, String dia, long ficha) {
    return escrever(browser, "PUT", SEMANA + "/" + dia, "{\"fichaId\":" + ficha + "}");
  }

  HttpResponse<String> descansar(TestBrowser browser, String dia) {
    return escrever(browser, "DELETE", SEMANA + "/" + dia, null);
  }

  static JsonNode json(HttpResponse<String> resposta) {
    return JSON.readTree(resposta.body());
  }

  static JsonNode ler(TestBrowser browser, String caminho) {
    HttpResponse<String> resposta = browser.get(caminho);
    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(200);
    return json(resposta);
  }

  /** Os nomes dos exercícios da ficha, na ordem da resposta. */
  static List<String> nomes(JsonNode ficha) {
    List<String> nomes = new ArrayList<>();
    ficha.get("exercicios").forEach(exercicio -> nomes.add(exercicio.get("nome").asString()));
    return nomes;
  }

  /** A semana como "SEGUNDA=Treino A", com "-" no descanso. */
  String semana(TestBrowser browser) {
    List<String> dias = new ArrayList<>();
    ler(browser, SEMANA)
        .get("dias")
        .forEach(dia -> {
          JsonNode ficha = dia.get("ficha");
          dias.add(
              dia.get("dia").asString()
                  + "="
                  + (ficha.isNull() ? "-" : ficha.get("nome").asString()));
        });
    return dias.stream().collect(Collectors.joining(" "));
  }

  long contar(String tabela) {
    return jdbc.sql("select count(*) from " + tabela).query(Long.class).single();
  }
}
