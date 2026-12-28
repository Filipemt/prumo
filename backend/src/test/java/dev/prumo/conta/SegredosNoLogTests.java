package dev.prumo.conta;

import static org.assertj.core.api.Assertions.assertThat;

import dev.prumo.conta.AgendaSimulada.Consentimento;
import dev.prumo.conta.AgendaSimulada.Renovacao;
import dev.prumo.conta.service.AcessoGoogleAgenda;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Base64;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.logging.LogLevel;
import org.springframework.boot.logging.LoggingSystem;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;

/** Com todo o log em DEBUG, o que o backend manda e recebe do Google continua fora dele. */
@ExtendWith(OutputCaptureExtension.class)
class SegredosNoLogTests extends TesteDeAgenda {

  private static final String ENVIO = "o.s.web.client.DefaultRestClient         : Writing [";

  @Autowired AcessoGoogleAgenda acesso;

  private final LoggingSystem log = LoggingSystem.get(getClass().getClassLoader());

  @BeforeEach
  void ligarDebug() {
    log.setLogLevel(LoggingSystem.ROOT_LOGGER_NAME, LogLevel.DEBUG);
    log.setLogLevel("org.springframework.web", LogLevel.DEBUG);
  }

  @AfterEach
  void voltarAoPadrao() {
    log.setLogLevel(LoggingSystem.ROOT_LOGGER_NAME, LogLevel.INFO);
    log.setLogLevel("org.springframework.web", null);
  }

  @Test
  @DisplayName("CA5: em DEBUG o login não escreve o código, o verificador nem a credencial")
  void trocaDoLogin(CapturedOutput saida) {
    entrar(DONA);

    assertThat(saida).contains(ENVIO, "authorization_code");
    semSegredos(saida, List.of(FakeGoogle.ACCESS_TOKEN, FakeGoogle.REFRESH_TOKEN));
    assertThat(envios(saida)).doesNotContainPattern("(code|code_verifier)=\\[(?!omitido\\])");
  }

  @Test
  @DisplayName("CA5: em DEBUG a conexão da agenda não escreve o código nem os tokens")
  void trocaDaAgenda(CapturedOutput saida) {
    Map<String, String> pedido = pedirConexao(browser);
    String codigo = google.consentir(pedido, Consentimento.completo(DONA));

    browser.get(retorno("code=" + codigo, pedido.get("state")));

    assertThat(conexoes()).isEqualTo(1);
    assertThat(envios(saida)).contains("authorization_code").doesNotContain(codigo);
    semSegredos(saida, google.emitidos);
  }

  @ParameterizedTest(name = "CA5: em DEBUG a renovação {0} não escreve os tokens")
  @EnumSource(Renovacao.class)
  void renovacao(Renovacao resposta, CapturedOutput saida) {
    conectar(browser, Consentimento.completo(DONA));
    long dona = jdbc.sql("select usuario_id from conexao_google_agenda").query(Long.class).single();
    relogio.acertar("2026-12-22T16:00:00Z");
    google.renovacao = resposta;

    try {
      acesso.comAcesso(dona, token -> token);
    } catch (RuntimeException e) {
      assertThat(resposta).isNotEqualTo(Renovacao.ACEITA);
      assertThat(String.valueOf(e.getMessage())).doesNotContain(google.emitidos);
    }

    assertThat(google.renovados).hasSize(1);
    assertThat(envios(saida)).contains("refresh_token");
    semSegredos(saida, google.emitidos);
  }

  /** Só as linhas do corpo enviado: o código também aparece na URL das requisições recebidas. */
  private static String envios(CapturedOutput saida) {
    return saida.getAll().lines().filter(l -> l.contains("Writing [{")).reduce("", String::concat);
  }

  private static void semSegredos(CapturedOutput saida, List<String> tokens) {
    String basic = "cliente-de-teste:segredo-de-teste";
    List<String> segredos = new ArrayList<>(tokens);
    segredos.add("segredo-de-teste");
    segredos.add(Base64.getEncoder().encodeToString(basic.getBytes(StandardCharsets.UTF_8)));
    assertThat(segredos).isNotEmpty();
    segredos.forEach(segredo -> assertThat(saida.getAll()).doesNotContain(segredo));
  }
}
