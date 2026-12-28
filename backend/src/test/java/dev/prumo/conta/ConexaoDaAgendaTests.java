package dev.prumo.conta;

import static org.assertj.core.api.Assertions.assertThat;

import dev.prumo.conta.AgendaSimulada.Consentimento;
import java.net.http.HttpResponse;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;

@ExtendWith(OutputCaptureExtension.class)
class ConexaoDaAgendaTests extends TesteDeAgenda {

  private static final Consentimento COMPLETO = Consentimento.completo(DONA);

  @Test
  @DisplayName("CA1: o login não pede permissão de agenda e a agenda começa desconectada")
  void loginNaoPedeAgenda() {
    Map<String, String> login = FakeGoogle.INSTANCE.start(new TestBrowser(port));

    assertThat(login.get("scope")).doesNotContain("calendar");
    assertThat(situacao(browser)).isEqualTo(situacaoEsperada("DESCONECTADA"));
    assertThat(conexoes()).isZero();
  }

  @Test
  @DisplayName("CA2: o pedido ao Google pede só os eventos da própria agenda, com acesso renovável")
  void pedidoDeConexao() {
    Map<String, String> pedido = pedirConexao(browser);

    assertThat(pedido.get("scope").split("[ +]"))
        .containsExactlyInAnyOrder("openid", "email", AgendaSimulada.ESCOPO);
    assertThat(pedido)
        .containsEntry("access_type", "offline")
        .containsEntry("prompt", "consent")
        .containsEntry("login_hint", DONA)
        .containsEntry("response_type", "code")
        .containsEntry("code_challenge_method", "S256")
        .containsEntry("redirect_uri", "http://localhost:4200/api/conta/agenda/retorno")
        .containsKeys("state", "code_challenge");
  }

  @Test
  @DisplayName("CA2: quem autoriza fica conectado, inclusive em outro aparelho")
  void autorizarConecta() {
    HttpResponse<String> resposta = conectar(browser, COMPLETO);

    assertThat(resposta.statusCode()).isEqualTo(302);
    assertThat(destino(resposta)).isEqualTo(RESULTADO + "conectada");
    assertThat(situacao(browser)).isEqualTo(situacaoEsperada("CONECTADA"));
    assertThat(situacao(entrar(DONA))).isEqualTo(situacaoEsperada("CONECTADA"));
  }

  @Test
  @DisplayName("CA2: a conexão é só da conta que autorizou")
  void conexaoEDaConta() {
    conectar(browser, COMPLETO);

    assertThat(situacao(entrar("outra@example.com"))).isEqualTo(situacaoEsperada("DESCONECTADA"));
  }

  @Test
  @DisplayName("CA3: cancelar no Google deixa a agenda desconectada e o resto funcionando")
  void cancelar() {
    String state = pedirConexao(browser).get("state");

    HttpResponse<String> resposta = browser.get(retorno("error=access_denied", state));

    assertThat(destino(resposta)).isEqualTo(RESULTADO + "cancelada");
    assertThat(situacao(browser)).isEqualTo(situacaoEsperada("DESCONECTADA"));
    assertThat(browser.get("/api/auth/me").statusCode()).isEqualTo(200);
    assertThat(conexoes()).isZero();
  }

  @Test
  @DisplayName("CA3: desmarcar a permissão da agenda é recusa, mesmo aceitando o resto")
  void semOEscopoDaAgenda() {
    HttpResponse<String> resposta =
        conectar(browser, new Consentimento(DONA, true, "openid email", true));

    assertThat(destino(resposta)).isEqualTo(RESULTADO + "cancelada");
    assertThat(conexoes()).isZero();
  }

  @ParameterizedTest(name = "A agenda de {0} (verificado={1}) não é ligada a outra conta")
  @CsvSource({"intrusa@example.com, true", "outra@example.com, true", "dona@example.com, false"})
  void outraContaGoogle(String email, boolean verificado) {
    HttpResponse<String> resposta =
        conectar(browser, new Consentimento(email, verificado, COMPLETO.escopos(), true));

    assertThat(destino(resposta)).isEqualTo(RESULTADO + "outra_conta");
    assertThat(conexoes()).isZero();
  }

  @ParameterizedTest(name = "Retorno inválido ({0}) não conecta")
  @CsvSource({
    "code=agenda-inventado, STATE",
    "code=CODIGO, outro-state",
    "error=server_error, STATE",
    "nada=1, STATE"
  })
  void retornoInvalido(String query, String state) {
    Map<String, String> pedido = pedirConexao(browser);
    String codigo = google.consentir(pedido, COMPLETO);

    HttpResponse<String> resposta =
        browser.get(
            retorno(query.replace("CODIGO", codigo), state.replace("STATE", pedido.get("state"))));

    assertThat(destino(resposta)).isEqualTo(RESULTADO + "falha");
    assertThat(conexoes()).isZero();
  }

  @Test
  @DisplayName("Cada pedido vale uma vez: repetir o retorno ou usá-lo em outra sessão não conecta")
  void pedidoValeUmaVez() {
    Map<String, String> pedido = pedirConexao(browser);
    String primeiro = retorno("code=" + google.consentir(pedido, COMPLETO), pedido.get("state"));
    assertThat(destino(entrar(DONA).get(primeiro))).isEqualTo(RESULTADO + "falha");
    assertThat(destino(browser.get(primeiro))).isEqualTo(RESULTADO + "conectada");
    jdbc.sql("delete from conexao_google_agenda").update();

    String repetido = retorno("code=" + google.consentir(pedido, COMPLETO), pedido.get("state"));

    assertThat(destino(browser.get(repetido))).isEqualTo(RESULTADO + "falha");
    assertThat(conexoes()).isZero();
  }

  @Test
  @DisplayName("Sem token de renovação a conexão não vale")
  void semRefreshToken() {
    HttpResponse<String> resposta =
        conectar(browser, new Consentimento(DONA, true, COMPLETO.escopos(), false));

    assertThat(destino(resposta)).isEqualTo(RESULTADO + "falha");
    assertThat(conexoes()).isZero();
  }

  @Test
  @DisplayName("Uma tentativa que falha não derruba a conexão que já existia")
  void falhaNaoDesconecta() {
    conectar(browser, COMPLETO);
    byte[] antes = renovacaoGravada();

    conectar(browser, new Consentimento("intrusa@example.com", true, COMPLETO.escopos(), true));

    assertThat(situacao(browser)).isEqualTo(situacaoEsperada("CONECTADA"));
    assertThat(renovacaoGravada()).isEqualTo(antes);
  }

  private byte[] renovacaoGravada() {
    return jdbc.sql("select refresh_token from conexao_google_agenda").query(byte[].class).single();
  }

  @Test
  @DisplayName("CA5: os tokens não aparecem no banco, nas respostas nem no log")
  void tokensProtegidos(CapturedOutput log) {
    HttpResponse<String> conectada = conectar(browser, COMPLETO);
    conectar(browser, new Consentimento("intrusa@example.com", true, COMPLETO.escopos(), true));
    List<String> respostas =
        List.of(
            conectada.body(),
            conectada.headers().map().toString(),
            situacao(browser),
            browser.get("/api/auth/me").body());

    assertThat(google.emitidos).hasSizeGreaterThanOrEqualTo(4);
    assertThat(conexoes()).isEqualTo(1);
    for (String token : google.emitidos) {
      assertThat(gravado()).doesNotContain(token);
      assertThat(respostas).noneMatch(texto -> texto.contains(token));
      assertThat(log).doesNotContain(token);
    }
  }

  @ParameterizedTest(name = "CA6: sem login, {0} é recusado")
  @CsvSource({
    "/api/conta/agenda",
    "/api/conta/agenda/conectar",
    "/api/conta/agenda/retorno?code=x&state=y"
  })
  void semLogin(String rota) {
    TestBrowser anonimo = new TestBrowser(port);

    HttpResponse<String> resposta = anonimo.get(rota, "Accept", "text/html");

    assertThat(resposta.statusCode()).isEqualTo(401);
    assertThat(resposta.headers().firstValue("Location")).isEmpty();
    assertThat(conexoes()).isZero();
  }
}
