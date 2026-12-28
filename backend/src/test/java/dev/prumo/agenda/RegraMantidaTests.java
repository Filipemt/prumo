package dev.prumo.agenda;

import static dev.prumo.agenda.EventosDeExemplo.com;
import static dev.prumo.agenda.EventosDeExemplo.mestre;
import static dev.prumo.agenda.EventosDeExemplo.ocorrencia;
import static org.assertj.core.api.Assertions.assertThat;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

/** CA5: o que o Prumo não sabe escolher continua como está no Google. */
class RegraMantidaTests extends TesteDeEventos {

  private Map<String, Object> serie(String... regras) {
    var serie = mestre("s", regras);
    com(serie, "start", Map.of("dateTime", "2027-01-04T09:00:00-03:00"));
    com(serie, "end", Map.of("dateTime", "2027-01-04T10:00:00-03:00"));
    calendario.mestres.add(serie);
    calendario.eventos.add(ocorrencia("s", "2027-01-04"));
    calendario.eventos.add(ocorrencia("s", "2027-01-11"));
    return serie;
  }

  private static Map<String, Object> doDia11(String inicio, String fim, Object repeticao) {
    return pedido("titulo", "Outro", "inicio", inicio, "fim", fim, "repeticao", repeticao);
  }

  private static Map<String, String> apagandoOHorario(String dia) {
    Map<String, String> ponta = new HashMap<>();
    ponta.put("date", dia);
    ponta.put("dateTime", null);
    ponta.put("timeZone", null);
    return ponta;
  }

  @ParameterizedTest
  @CsvSource(
      delimiter = '|',
      textBlock =
          """
          RRULE:FREQ=WEEKLY;INTERVAL=2                      |
          RRULE:FREQ=WEEKLY;BYDAY=MO,WE;UNTIL=20270301T120000Z |
          RRULE:FREQ=WEEKLY;UNTIL=20270301T120000Z          | SEMANAL
          """)
  @DisplayName("CA5: editar outros campos não reenvia a regra")
  void outrosCampos(String regra, String repeticao) {
    var serie = serie(regra);

    var resposta =
        editar(
            "s_2027-01-11?alcance=TODOS",
            doDia11("2027-01-11T09:00", "2027-01-11T10:00", repeticao));

    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(200);
    assertThat(calendario.escritas().getFirst().corpo()).doesNotContainKey("recurrence");
    assertThat(serie).containsEntry("recurrence", List.of(regra));
  }

  @Test
  @DisplayName("CA5: este e os seguintes leva a regra personalizada para a série nova")
  void seguintes() {
    serie("RRULE:FREQ=WEEKLY;INTERVAL=2;UNTIL=20270301T120000Z");

    assertThat(
            editar(
                    "s_2027-01-11?alcance=ESTE_E_SEGUINTES",
                    doDia11("2027-01-11T09:00", "2027-01-11T10:00", null))
                .statusCode())
        .isEqualTo(200);

    assertThat(calendario.escritas().getFirst().corpo())
        .containsEntry(
            "recurrence", List.of("RRULE:FREQ=WEEKLY;INTERVAL=2;UNTIL=20270301T120000Z"));
    assertThat(calendario.escritas().getLast().corpo())
        .containsEntry(
            "recurrence", List.of("RRULE:FREQ=WEEKLY;INTERVAL=2;UNTIL=20270111T115959Z"));
  }

  @Test
  @DisplayName("Mudar o dia de uma série simples leva junto o fim e as datas excluídas")
  void mudaODia() {
    serie(
        "EXDATE;TZID=America/Sao_Paulo:20270118T090000",
        "RRULE:FREQ=WEEKLY;BYDAY=MO;UNTIL=20270125T120000Z");

    assertThat(
            editar(
                    "s_2027-01-11?alcance=TODOS",
                    doDia11("2027-01-12T15:00", "2027-01-12T16:00", null))
                .statusCode())
        .isEqualTo(200);

    assertThat(calendario.escritas().getFirst().corpo())
        .containsEntry(
            "recurrence",
            List.of(
                "EXDATE;TZID=America/Sao_Paulo:20270119T150000",
                "RRULE:FREQ=WEEKLY;UNTIL=20270126T180000Z"));
  }

  @Test
  @DisplayName("Passar a série para dia inteiro troca também o tipo do fim da regra")
  void paraDiaInteiro() {
    serie("RRULE:FREQ=WEEKLY;UNTIL=20270125T120000Z");

    var pedido =
        pedido("diaInteiro", true, "inicio", "2027-01-11", "fim", "2027-01-11", "repeticao", null);
    assertThat(editar("s_2027-01-11?alcance=TODOS", pedido).statusCode()).isEqualTo(200);

    var corpo = calendario.escritas().getFirst().corpo();
    assertThat(corpo)
        .containsEntry("start", apagandoOHorario("2027-01-04"))
        .containsEntry("end", apagandoOHorario("2027-01-05"))
        .containsEntry("recurrence", List.of("RRULE:FREQ=WEEKLY;UNTIL=20270125"));
  }

  @Test
  @DisplayName("Data excluída conta nas vezes já usadas e não segue para a série nova")
  void contagemComExcluida() {
    serie("EXDATE:20270104T120000Z,20270125T120000Z", "RRULE:FREQ=WEEKLY;COUNT=6");
    calendario.eventos.removeFirst();

    assertThat(
            editar(
                    "s_2027-01-11?alcance=ESTE_E_SEGUINTES",
                    doDia11("2027-01-11T09:00", "2027-01-11T10:00", null))
                .statusCode())
        .isEqualTo(200);

    assertThat(calendario.escritas().getFirst().corpo())
        .containsEntry(
            "recurrence",
            List.of("EXDATE;TZID=America/Sao_Paulo:20270125T090000", "RRULE:FREQ=WEEKLY;COUNT=5"));
  }

  @Test
  @DisplayName("CA4: a série de dia inteiro acaba na véspera da ocorrência escolhida")
  void encerraDiaInteiro() {
    var serie = serie("RRULE:FREQ=WEEKLY");
    com(serie, "start", Map.of("date", "2027-01-04"));
    com(serie, "end", Map.of("date", "2027-01-05"));
    var alvo = calendario.eventos.getLast();
    com(alvo, "start", Map.of("date", "2027-01-11"));
    com(alvo, "end", Map.of("date", "2027-01-12"));
    com(alvo, "originalStartTime", Map.of("date", "2027-01-11"));

    assertThat(excluir("s_2027-01-11?alcance=ESTE_E_SEGUINTES").statusCode()).isEqualTo(204);

    assertThat(calendario.escritas().getFirst().corpo())
        .containsEntry("recurrence", List.of("RRULE:FREQ=WEEKLY;UNTIL=20270110"));
  }

  @Test
  @DisplayName("CA9: a ocorrência cuja série foi excluída não é alterada")
  void serieExcluida() {
    var serie = serie("RRULE:FREQ=WEEKLY");
    com(serie, "status", "cancelled");

    assertThat(excluir("s_2027-01-11?alcance=TODOS").statusCode()).isEqualTo(404);

    assertThat(calendario.escritas()).isEmpty();
  }
}
