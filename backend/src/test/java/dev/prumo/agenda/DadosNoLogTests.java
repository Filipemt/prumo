package dev.prumo.agenda;

import static dev.prumo.agenda.EventosDeExemplo.com;
import static dev.prumo.agenda.EventosDeExemplo.mestre;
import static dev.prumo.agenda.EventosDeExemplo.ocorrencia;
import static org.assertj.core.api.Assertions.assertThat;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.boot.logging.LogLevel;
import org.springframework.boot.logging.LoggingSystem;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;

/** Com todo o log em DEBUG, o token e o que há na agenda continuam fora dele. */
@ExtendWith(OutputCaptureExtension.class)
class DadosNoLogTests extends TesteDeEventos {

  private static final List<String> DADOS =
      List.of("idsigiloso", "Titulo sigiloso", "Local sigiloso", "Pauta sigilosa", "meet-sigiloso");

  private final LoggingSystem log = LoggingSystem.get(getClass().getClassLoader());

  @BeforeEach
  void ligarDebug() {
    log.setLogLevel(LoggingSystem.ROOT_LOGGER_NAME, LogLevel.DEBUG);
    log.setLogLevel("org.springframework.web", LogLevel.DEBUG);
    calendario.mestres.add(com(mestre("s", "RRULE:FREQ=DAILY"), "summary", "Titulo sigiloso"));
    var evento = ocorrencia("s", "2027-01-04");
    com(evento, "id", "idsigiloso");
    com(evento, "summary", "Titulo sigiloso");
    com(evento, "location", "Local sigiloso");
    com(evento, "description", "Pauta sigilosa");
    com(evento, "hangoutLink", "https://meet.example.com/meet-sigiloso");
    calendario.eventos.add(evento);
  }

  @AfterEach
  void voltarAoPadrao() {
    log.setLogLevel(LoggingSystem.ROOT_LOGGER_NAME, LogLevel.INFO);
    log.setLogLevel("org.springframework.web", null);
  }

  private void semCorpos(CapturedOutput saida) {
    DADOS.stream()
        .filter(dado -> !"idsigiloso".equals(dado))
        .forEach(dado -> assertThat(saida.getAll()).doesNotContain(dado));
    tokensEmitidos().forEach(token -> assertThat(saida.getAll()).doesNotContain(token));
  }

  private void semDados(CapturedOutput saida) {
    List<String> segredos = new ArrayList<>(tokensEmitidos());
    assertThat(segredos).isNotEmpty();
    segredos.addAll(DADOS);
    segredos.forEach(segredo -> assertThat(saida.getAll()).doesNotContain(segredo));
  }

  @Test
  @DisplayName("Em DEBUG a consulta não escreve o token nem os dados dos eventos")
  void consulta(CapturedOutput saida) {
    assertThat(consultar(SEMANA)).hasSize(1);

    // Sem isto, um DEBUG desligado passaria.
    assertThat(saida).contains("DefaultRestClient", "Writing [EventosResponse");
    semDados(saida);
  }

  @Test
  @DisplayName("Em DEBUG a busca da série pelo id também não os escreve")
  void serieBuscada(CapturedOutput saida) {
    calendario.omitirMestresDaLista = true;

    assertThat(consultar(SEMANA)).hasSize(1);

    semDados(saida);
  }

  @Test
  @DisplayName("Em DEBUG a resposta ilegível do Google não vai para o log")
  void respostaIlegivel(CapturedOutput saida) {
    com(calendario.eventos.getFirst(), "organizer", "Titulo sigiloso");

    assertThat(navegador().get(SEMANA).statusCode()).isEqualTo(503);

    semDados(saida);
  }

  @Test
  @DisplayName("Em DEBUG a falha do Google não escreve o token nem o corpo do erro")
  void falha(CapturedOutput saida) {
    calendario.falha = 500;

    assertThat(navegador().get(SEMANA).statusCode()).isEqualTo(503);

    assertThat(saida).contains("status: 500").doesNotContain("segredo\"");
    semDados(saida);
  }

  @Test
  @DisplayName("Em DEBUG a criação não escreve o token nem os dados do evento")
  void criacao(CapturedOutput saida) {
    assertThat(criar(sigiloso()).statusCode()).isEqualTo(201);

    assertThat(saida).contains("DefaultRestClient", "Writing [");
    semDados(saida);
  }

  @Test
  @DisplayName("Em DEBUG a edição da série também não os escreve")
  void edicaoDaSerie(CapturedOutput saida) {
    calendario.mestres.getFirst().put("description", "Pauta sigilosa");
    calendario.mestres.getFirst().put("attendees", List.of(Map.of("email", "meet-sigiloso")));

    var resposta = editar("idsigiloso?alcance=ESTE_E_SEGUINTES", sigiloso());

    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(200);
    semCorpos(saida);
  }

  @ParameterizedTest
  @ValueSource(
      strings = {
        "{\"titulo\":\"Titulo sigiloso\",\"cor\":\"Local sigiloso\",\"inicio\":\"Pauta sigilosa\"}",
        "{\"titulo\":\"A\",\"diaInteiro\":\"Pauta sigilosa\"}",
        "{\"titulo\":{\"x\":\"Titulo sigiloso\"}}",
        "{\"titulo\":\"Titulo sigiloso\",\"local\":Local sigiloso}",
        "[\"Titulo sigiloso\"]"
      })
  @DisplayName("Em DEBUG o pedido recusado não vai para o log")
  void pedidoRecusado(String corpo, CapturedOutput saida) {
    assertThat(navegador().post(ROTA, corpo).statusCode()).isEqualTo(400);

    semDados(saida);
  }

  @Test
  @DisplayName("Em DEBUG a falha do Google na escrita não escreve o corpo")
  void falhaNaEscrita(CapturedOutput saida) {
    calendario.metodoQueFalha = "POST";
    calendario.statusDaFalha = 500;

    assertThat(criar(sigiloso()).statusCode()).isEqualTo(503);

    assertThat(saida).contains("status: 500");
    semDados(saida);
  }

  private static Map<String, Object> sigiloso() {
    return pedido(
        "titulo", "Titulo sigiloso", "local", "Local sigiloso", "descricao", "Pauta sigilosa");
  }
}
