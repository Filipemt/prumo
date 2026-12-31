package dev.prumo.conta;

import static dev.prumo.conta.FakeGoogle.conta;
import static org.assertj.core.api.Assertions.assertThat;

import dev.prumo.RelogioDeTeste;
import dev.prumo.TestcontainersConfiguration;
import java.net.http.HttpResponse;
import java.sql.Timestamp;
import java.time.Instant;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.simple.JdbcClient;

/** As áreas que cada pessoa usa: API real, PostgreSQL real e contas fictícias. */
@SpringBootTest(
    webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
    properties = {
      "prumo.auth.google.client-id=cliente-de-teste",
      "prumo.auth.google.client-secret=segredo-de-teste",
      "prumo.auth.allowed-emails=dona@example.com, outra@example.com",
      "prumo.auth.login-limit.max=1000"
    })
@Import({
  TestcontainersConfiguration.class,
  FakeGoogleConfiguration.class,
  RelogioDeTeste.Configuracao.class
})
class AreasTests {

  private static final String AREAS = "/api/conta/areas";
  private static final String TODAS =
      "{\"financas\":true,\"treino\":true,\"tarefas\":true,\"agenda\":true}";
  private static final String NENHUMA =
      "{\"financas\":false,\"treino\":false,\"tarefas\":false,\"agenda\":false}";

  @LocalServerPort int port;
  @Autowired JdbcClient jdbc;
  @Autowired RelogioDeTeste relogio;

  TestBrowser dona;

  @BeforeEach
  void preparar() {
    jdbc.sql("delete from conexao_google_agenda").update();
    jdbc.sql("delete from spring_session").update();
    jdbc.sql("delete from usuario").update();
    relogio.reiniciar();
    dona = entrar("dona@example.com");
  }

  @Test
  @DisplayName("conta que nunca escolheu vê todas as áreas ligadas e areasEscolhidas falso")
  void nuncaEscolheu() {
    assertThat(dona.get("/api/auth/me").body())
        .isEqualTo(me("Pessoa Fictícia", "dona@example.com", TODAS, false));
  }

  @Test
  @DisplayName("PUT grava as áreas, devolve o estado e o /me seguinte reflete")
  void gravaEReflete() {
    String escolha = "{\"financas\":false,\"treino\":true,\"tarefas\":true,\"agenda\":false}";

    HttpResponse<String> resposta = put(dona, escolha);

    assertThat(resposta.statusCode()).isEqualTo(200);
    assertThat(resposta.body()).isEqualTo("{\"areas\":" + escolha + ",\"areasEscolhidas\":true}");
    assertThat(dona.get("/api/auth/me").body())
        .isEqualTo(me("Pessoa Fictícia", "dona@example.com", escolha, true));
    assertThat(escolhidaEm("dona@example.com")).isEqualTo(RelogioDeTeste.PADRAO);
  }

  @Test
  @DisplayName("a escolha vale em outro aparelho da mesma conta")
  void outroAparelho() {
    put(dona, "{\"financas\":false,\"treino\":true,\"tarefas\":true,\"agenda\":true}");

    TestBrowser celular = entrar("dona@example.com");

    assertThat(celular.get("/api/auth/me").body())
        .contains("\"areas\":{\"financas\":false,\"treino\":true", "\"areasEscolhidas\":true");
  }

  @Test
  @DisplayName("aceita as quatro áreas desligadas")
  void nenhumaArea() {
    HttpResponse<String> resposta = put(dona, NENHUMA);

    assertThat(resposta.statusCode()).isEqualTo(200);
    assertThat(dona.get("/api/auth/me").body())
        .isEqualTo(me("Pessoa Fictícia", "dona@example.com", NENHUMA, true));
  }

  @Test
  @DisplayName("escolher de novo troca as áreas e atualiza o momento da escolha")
  void escolherDeNovo() {
    put(dona, NENHUMA);
    relogio.acertar("2026-12-23T10:00:00Z");

    put(dona, TODAS);

    assertThat(dona.get("/api/auth/me").body())
        .isEqualTo(me("Pessoa Fictícia", "dona@example.com", TODAS, true));
    assertThat(escolhidaEm("dona@example.com")).isEqualTo(Instant.parse("2026-12-23T10:00:00Z"));
  }

  @ParameterizedTest
  @ValueSource(
      strings = {
        "{}",
        "{\"financas\":false,\"treino\":false,\"tarefas\":false}",
        "{\"financas\":false,\"treino\":false,\"tarefas\":false,\"agenda\":null}",
        "{\"financas\":\"false\",\"treino\":false,\"tarefas\":false,\"agenda\":false}",
        "{\"financas\":0,\"treino\":false,\"tarefas\":false,\"agenda\":false}",
        "{\"financas\":false,\"treino\":false,\"tarefas\":false,\"agenda\":false,\"hoje\":false}",
        "{\"financas\":false,\"treino\":false,\"tarefas\":false,\"agenda\":false,\"usuarioId\":1}",
        "[]",
        "texto"
      })
  @DisplayName("corpo incompleto, não booleano ou com campo desconhecido é recusado sem gravar")
  void validacao(String corpo) {
    HttpResponse<String> resposta = put(dona, corpo);

    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(400);
    assertThat(resposta.headers().firstValue("Content-Type"))
        .hasValueSatisfying(tipo -> assertThat(tipo).startsWith("application/problem+json"));
    assertThat(dona.get("/api/auth/me").body())
        .isEqualTo(me("Pessoa Fictícia", "dona@example.com", TODAS, false));
    assertThat(escolhidaEm("dona@example.com")).isNull();
  }

  @Test
  @DisplayName("o erro de validação aponta o campo e não repete o valor recebido")
  void erroPorCampo() {
    HttpResponse<String> resposta =
        put(dona, "{\"financas\":\"segredo-ficticio\",\"treino\":true,\"tarefas\":true}");

    assertThat(resposta.statusCode()).isEqualTo(400);
    assertThat(resposta.body()).contains("\"erros\"").contains("financas");
    assertThat(resposta.body()).doesNotContain("segredo-ficticio");
  }

  @Test
  @DisplayName("sem login, a escolha é recusada com 401 e nada é gravado")
  void semLogin() {
    TestBrowser anonimo = new TestBrowser(port);
    anonimo.get("/api/auth/me");

    HttpResponse<String> resposta = put(anonimo, NENHUMA);

    assertThat(resposta.statusCode()).isEqualTo(401);
    assertThat(escolhidaEm("dona@example.com")).isNull();
    assertThat(dona.get("/api/auth/me").body()).contains(TODAS);
  }

  @Test
  @DisplayName("escrita com sessão e sem o cabeçalho CSRF é recusada")
  void semCsrf() {
    HttpResponse<String> resposta = dona.send("PUT", AREAS, NENHUMA);

    assertThat(resposta.statusCode()).isEqualTo(403);
    assertThat(escolhidaEm("dona@example.com")).isNull();
  }

  @Test
  @DisplayName("a escolha de uma conta não muda a de outra")
  void isolamento() {
    TestBrowser outra = entrar("outra@example.com");

    put(dona, NENHUMA);

    assertThat(outra.get("/api/auth/me").body())
        .isEqualTo(me("Pessoa Fictícia", "outra@example.com", TODAS, false));
    assertThat(escolhidaEm("outra@example.com")).isNull();
  }

  private TestBrowser entrar(String email) {
    TestBrowser navegador = new TestBrowser(port);
    FakeGoogle.INSTANCE.login(navegador, conta(email, "Pessoa Fictícia"));
    return navegador;
  }

  private static HttpResponse<String> put(TestBrowser navegador, String corpo) {
    navegador.get("/api/auth/me");
    return navegador.send("PUT", AREAS, corpo, "X-XSRF-TOKEN", navegador.cookie("XSRF-TOKEN"));
  }

  private static String me(String nome, String email, String areas, boolean escolhidas) {
    return "{\"nome\":\"%s\",\"email\":\"%s\",\"areas\":%s,\"areasEscolhidas\":%s}"
        .formatted(nome, email, areas, escolhidas);
  }

  private Instant escolhidaEm(String email) {
    Timestamp momento =
        jdbc.sql("select areas_escolhidas_em from usuario where email = ?")
            .param(email)
            .query(Timestamp.class)
            .optional()
            .orElse(null);
    return momento == null ? null : momento.toInstant();
  }
}
