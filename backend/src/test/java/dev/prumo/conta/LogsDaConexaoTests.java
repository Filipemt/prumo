package dev.prumo.conta;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import dev.prumo.conta.AgendaSimulada.Consentimento;
import dev.prumo.conta.service.AcessoGoogleAgenda;
import dev.prumo.conta.service.UsoDaAgendaException;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.web.client.HttpClientErrorException;

@ExtendWith(OutputCaptureExtension.class)
class LogsDaConexaoTests extends TesteDeAgenda {

  @Autowired AcessoGoogleAgenda acesso;

  private long dona() {
    return jdbc.sql("select id from usuario").query(Long.class).single();
  }

  private void semSegredos(CapturedOutput saida) {
    assertThat(saida).doesNotContain(DONA);
    google.emitidos.forEach(token -> assertThat(saida).doesNotContain(token));
  }

  @Test
  @DisplayName("O resultado da conexão é registrado com o usuário")
  void conexao(CapturedOutput saida) {
    conectar(browser, Consentimento.completo(DONA));

    assertThat(saida)
        .containsOnlyOnce("Agenda conectada com sucesso (302, ")
        .doesNotContain("Conexão da agenda não concluída");
    semSegredos(saida);
  }

  @Test
  @DisplayName("Consulta da situação e renovação dos tokens são registradas")
  void consultaERenovacao(CapturedOutput saida) {
    conectar(browser, Consentimento.completo(DONA));
    situacao(browser);
    relogio.acertar("2026-12-22T16:00:00Z");

    acesso.comAcesso(dona(), token -> token);

    assertThat(saida)
        .containsOnlyOnce("Conexão da agenda consultada com sucesso (200, ")
        .containsOnlyOnce("Tokens da agenda renovados (usuário " + dona() + ")");
    semSegredos(saida);
  }

  @Test
  @DisplayName("Retorno com state desconhecido é registrado como falha")
  void retornoRecusado(CapturedOutput saida) {
    browser.get(retorno("code=codigo-sigiloso", "state-sigiloso"));

    assertThat(saida)
        .containsOnlyOnce("Conexão da agenda não concluída: FALHA (usuário " + dona() + ")")
        .containsOnlyOnce("Não foi possível concluir a conexão da agenda: erro interno (302, ")
        .doesNotContain("Agenda conectada")
        .doesNotContain("codigo-sigiloso");
  }

  @Test
  @DisplayName("Acesso recusado mesmo renovado vira aviso e marca a reconexão")
  void acessoPerdido(CapturedOutput saida) {
    conectar(browser, Consentimento.completo(DONA));
    var recusa =
        HttpClientErrorException.create(
            HttpStatus.UNAUTHORIZED, "corpo sigiloso", HttpHeaders.EMPTY, new byte[0], null);

    assertThatThrownBy(() ->
            acesso.comAcesso(
                dona(),
                token -> {
                  throw recusa;
                }))
        .isInstanceOf(UsoDaAgendaException.class);

    assertThat(saida)
        .contains(
            "Google recusou o acesso à agenda já renovado (usuário " + dona() + ")",
            "Agenda marcada para reconexão (usuário " + dona() + ")")
        .doesNotContain("corpo sigiloso");
    semSegredos(saida);
  }

  @Test
  @DisplayName("Token gravado que não abre mais vira aviso")
  void tokenIlegivel(CapturedOutput saida) {
    conectar(browser, Consentimento.completo(DONA));
    jdbc.sql("update conexao_google_agenda set access_token = refresh_token").update();

    assertThatThrownBy(() -> acesso.comAcesso(dona(), token -> token))
        .isInstanceOf(UsoDaAgendaException.class);

    assertThat(saida).contains("WARN", "Tokens da agenda ilegíveis (usuário " + dona() + ")");
    semSegredos(saida);
  }
}
