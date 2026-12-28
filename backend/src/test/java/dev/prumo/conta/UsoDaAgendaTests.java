package dev.prumo.conta;

import static org.assertj.core.api.Assertions.assertThat;

import dev.prumo.conta.AgendaSimulada.Consentimento;
import dev.prumo.conta.AgendaSimulada.Renovacao;
import dev.prumo.conta.security.UsuarioAutenticado;
import dev.prumo.conta.service.AcessoGoogleAgenda;
import java.net.http.HttpResponse;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.client.HttpClientErrorException;

/** O ponto de acesso que as rotas de eventos usam, exercitado por uma rota só de teste. */
@Import(UsoDaAgendaTests.RotaDeUso.class)
class UsoDaAgendaTests extends TesteDeAgenda {

  private static final String ROTA = "/api/teste/agenda";

  /** Tokens com que a chamada à agenda foi feita, e quantas ainda serão recusadas. */
  static final List<String> usados = new CopyOnWriteArrayList<>();

  static volatile int recusas;

  @TestConfiguration(proxyBeanMethods = false)
  @RestController
  static class RotaDeUso {
    private final AcessoGoogleAgenda acesso;

    RotaDeUso(AcessoGoogleAgenda acesso) {
      this.acesso = acesso;
    }

    @GetMapping(ROTA)
    String usar(@AuthenticationPrincipal UsuarioAutenticado usuario) {
      return acesso.comAcesso(
          usuario.id(),
          token -> {
            usados.add(token);
            if (recusas > 0) {
              recusas--;
              throw HttpClientErrorException.create(
                  HttpStatus.UNAUTHORIZED, "", HttpHeaders.EMPTY, new byte[0], null);
            }
            return "ok";
          });
    }
  }

  @BeforeEach
  void zerar() {
    usados.clear();
    recusas = 0;
  }

  private void conectada() {
    conectar(browser, Consentimento.completo(DONA));
  }

  private void vencerAcesso() {
    relogio.acertar("2026-12-22T16:00:00Z");
  }

  @Test
  @DisplayName("Com o acesso válido a agenda é usada sem renovar")
  void acessoValido() {
    conectada();
    relogio.acertar("2026-12-22T15:50:00Z");

    assertThat(browser.get(ROTA).body()).isEqualTo("ok");

    assertThat(usados).containsExactly(google.emitidos.getFirst());
    assertThat(google.renovados).isEmpty();
  }

  @Test
  @DisplayName("CA4: o acesso vencido é renovado uma vez e o novo é guardado")
  void renovaAcessoVencido() {
    conectada();
    vencerAcesso();

    browser.get(ROTA);
    browser.get(ROTA);

    assertThat(google.renovados).containsExactly(google.emitidos.get(1));
    String novo = google.emitidos.getLast();
    assertThat(usados).containsExactly(novo, novo);
    assertThat(gravado()).doesNotContain(novo);
  }

  @Test
  @DisplayName("CA4: acesso revogado pede nova conexão sem derrubar a sessão do Prumo")
  void revogado() {
    conectada();
    vencerAcesso();
    google.renovacao = Renovacao.REVOGADA;

    HttpResponse<String> resposta = browser.get(ROTA);

    assertThat(resposta.statusCode()).isEqualTo(409);
    assertThat(resposta.headers().firstValue("Content-Type"))
        .hasValueSatisfying(tipo -> assertThat(tipo).startsWith("application/problem+json"));
    assertThat(resposta.body()).contains("\"codigo\":\"AGENDA_RECONECTAR\"");
    assertThat(situacao(browser)).isEqualTo(situacaoEsperada("RECONECTAR"));
    assertThat(browser.get("/api/auth/me").statusCode()).isEqualTo(200);
    assertThat(browser.get(ROTA).body()).contains("AGENDA_RECONECTAR");
    assertThat(google.renovados).hasSize(1);
  }

  @Test
  @DisplayName("CA4: quem precisa reconectar volta a usar depois de autorizar de novo")
  void reconectar() {
    conectada();
    vencerAcesso();
    google.renovacao = Renovacao.REVOGADA;
    browser.get(ROTA);
    google.renovacao = Renovacao.ACEITA;

    conectada();

    assertThat(situacao(browser)).isEqualTo(situacaoEsperada("CONECTADA"));
    assertThat(browser.get(ROTA).body()).isEqualTo("ok");
  }

  @Test
  @DisplayName("CA4: acesso recusado antes de vencer é renovado e a chamada repetida")
  void recusadoAntesDoPrazo() {
    conectada();
    recusas = 1;

    assertThat(browser.get(ROTA).body()).isEqualTo("ok");

    assertThat(usados).hasSize(2).doesNotHaveDuplicates();
    assertThat(situacao(browser)).isEqualTo(situacaoEsperada("CONECTADA"));
  }

  @Test
  @DisplayName("CA4: se o acesso recém-renovado também é recusado, pede nova conexão")
  void recusadoDeNovo() {
    conectada();
    recusas = 2;

    assertThat(browser.get(ROTA).body()).contains("AGENDA_RECONECTAR");

    assertThat(situacao(browser)).isEqualTo(situacaoEsperada("RECONECTAR"));
  }

  @Test
  @DisplayName("Quem nunca conectou recebe a indicação, sem chamada ao Google")
  void nuncaConectou() {
    HttpResponse<String> resposta = browser.get(ROTA);

    assertThat(resposta.statusCode()).isEqualTo(409);
    assertThat(resposta.body()).contains("\"codigo\":\"AGENDA_DESCONECTADA\"");
    assertThat(usados).isEmpty();
  }

  @Test
  @DisplayName("A agenda de uma conta não serve para outra")
  void acessoEDoDono() {
    conectada();

    assertThat(entrar("outra@example.com").get(ROTA).body()).contains("AGENDA_DESCONECTADA");
    assertThat(usados).isEmpty();
  }

  @Test
  @DisplayName("Os tokens copiados para a linha de outra conta não servem a ela")
  void tokensDeOutraConta() {
    conectada();
    TestBrowser outra = entrar("outra@example.com");
    jdbc.sql(
            "insert into conexao_google_agenda"
                + " (usuario_id, refresh_token, access_token, access_token_expira_em)"
                + " select u.id, c.refresh_token, c.access_token, c.access_token_expira_em"
                + " from conexao_google_agenda c, usuario u where u.email = 'outra@example.com'")
        .update();

    assertThat(situacao(outra)).isEqualTo(situacaoEsperada("RECONECTAR"));
    assertThat(outra.get(ROTA).body()).contains("AGENDA_RECONECTAR");
    assertThat(usados).isEmpty();
  }

  @Test
  @DisplayName("Google fora do ar na renovação não desconecta a agenda")
  void googleForaDoAr() {
    conectada();
    vencerAcesso();
    google.renovacao = Renovacao.FORA_DO_AR;

    HttpResponse<String> resposta = browser.get(ROTA);

    assertThat(resposta.statusCode()).isEqualTo(503);
    assertThat(resposta.body()).contains("\"codigo\":\"GOOGLE_INDISPONIVEL\"");
    assertThat(situacao(browser)).isEqualTo(situacaoEsperada("CONECTADA"));
  }

  @Test
  @DisplayName("Uma recusa atrasada não apaga a conexão feita nesse meio-tempo")
  void recusaAtrasada() {
    conectada();
    vencerAcesso();
    google.renovacao = Renovacao.REVOGADA;
    google.duranteARenovacao =
        () -> jdbc.sql("update conexao_google_agenda set refresh_token = '\\x0102'").update();

    browser.get(ROTA);

    assertThat(
            jdbc.sql("select refresh_token from conexao_google_agenda")
                .query(byte[].class)
                .single())
        .containsExactly(1, 2);
  }

  @Test
  @DisplayName("Token que não pode mais ser lido pede nova conexão, sem apagar o que há")
  void tokenIlegivel() {
    conectada();
    jdbc.sql("update conexao_google_agenda set refresh_token = '\\x0102030405'").update();
    List<String> antes = new ArrayList<>(google.renovados);

    assertThat(situacao(browser)).isEqualTo(situacaoEsperada("RECONECTAR"));
    assertThat(browser.get(ROTA).body()).contains("AGENDA_RECONECTAR");
    assertThat(google.renovados).isEqualTo(antes);
    assertThat(conexoes()).isEqualTo(1);
  }
}
