package dev.prumo.agenda;

import static dev.prumo.agenda.EventosDeExemplo.ocorrencia;
import static org.assertj.core.api.Assertions.assertThat;

import java.net.http.HttpResponse;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

class FalhasDaConsultaTests extends TesteDeEventos {

  private void assertIndisponivel(HttpResponse<String> resposta) {
    assertThat(resposta.statusCode()).isEqualTo(503);
    assertThat(resposta.headers().firstValue("Content-Type"))
        .hasValueSatisfying(tipo -> assertThat(tipo).startsWith("application/problem+json"));
    assertThat(ler(resposta.body()).get("codigo").asString()).isEqualTo("GOOGLE_INDISPONIVEL");
    assertThat(ler(resposta.body()).get("detail").asString())
        .isEqualTo("O Google Agenda não respondeu. Tente de novo.");
    assertThat(resposta.body()).doesNotContain("segredo", "127.0.0.1");
  }

  @ParameterizedTest
  @ValueSource(ints = {403, 429, 500, 503})
  @DisplayName("CA7: falha do Google vira erro claro, e o resto do Prumo continua")
  void falha(int status) {
    calendario.falha = status;

    assertIndisponivel(navegador().get(SEMANA));

    assertThat(navegador().get("/api/auth/me").statusCode()).isEqualTo(200);
    assertThat(situacaoDaAgenda()).contains("CONECTADA");
  }

  @Test
  @DisplayName("CA7: Google lento demais é tratado como indisponível")
  void lento() {
    calendario.atrasoEmMillis = 1500;

    assertIndisponivel(navegador().get(SEMANA));
  }

  @Test
  @DisplayName("CA5: página que nunca acaba vira erro, sem devolver a lista pela metade")
  void paginasSemFim() {
    calendario.tamanhoDaPagina = 0;
    calendario.eventos.add(ocorrencia("s", "2027-01-04"));

    assertIndisponivel(navegador().get(SEMANA));
  }

  @Test
  @DisplayName("Acesso recusado pelo Google é renovado e a consulta repetida")
  void renovaERepete() {
    calendario.recusas = 1;

    assertThat(consultar(SEMANA)).isEmpty();

    assertThat(calendario.pedidos.getLast().token()).isEqualTo(tokensEmitidos().getLast());
    assertThat(calendario.pedidos)
        .extracting(CalendarioSimulado.Pedido::token)
        .doesNotHaveDuplicates();
  }

  @Test
  @DisplayName("Sem login a consulta responde 401")
  void semLogin() {
    assertThat(navegadorSemLogin().get(SEMANA).statusCode()).isEqualTo(401);
    assertThat(calendario.pedidos).isEmpty();
  }

  @Test
  @DisplayName("A agenda de uma conta não aparece para outra")
  void outraConta() {
    var resposta = navegadorDeOutraConta().get(SEMANA);

    assertThat(resposta.statusCode()).isEqualTo(409);
    assertThat(resposta.body()).contains("\"codigo\":\"AGENDA_DESCONECTADA\"");
    assertThat(calendario.pedidos).isEmpty();
  }

  @Test
  @DisplayName("Acesso revogado pede nova conexão")
  void revogado() {
    revogarAcesso();

    var resposta = navegador().get(SEMANA);

    assertThat(resposta.statusCode()).isEqualTo(409);
    assertThat(resposta.body()).contains("\"codigo\":\"AGENDA_RECONECTAR\"");
  }
}
