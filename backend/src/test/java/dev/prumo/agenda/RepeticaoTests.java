package dev.prumo.agenda;

import static dev.prumo.agenda.EventosDeExemplo.mestre;
import static dev.prumo.agenda.EventosDeExemplo.ocorrencia;
import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import tools.jackson.databind.JsonNode;

class RepeticaoTests extends TesteDeEventos {

  private static List<String> campo(List<JsonNode> eventos, String nome) {
    return eventos.stream().map(e -> e.get(nome).asString()).toList();
  }

  @Test
  @DisplayName("CA2: recebo cada ocorrência do período, com id próprio e marcada como repetida")
  void ocorrencias() {
    calendario.mestres.add(mestre("s", "RRULE:FREQ=DAILY"));
    calendario.eventos.add(ocorrencia("s", "2027-01-04"));
    calendario.eventos.add(ocorrencia("s", "2027-01-05"));
    calendario.eventos.add(ocorrencia("s", "2027-01-12"));

    var eventos = consultar(SEMANA);

    assertThat(ids(eventos)).containsExactly("s_2027-01-04", "s_2027-01-05");
    assertThat(campo(eventos, "repetido")).containsExactly("true", "true");
    assertThat(campo(eventos, "repeticao")).containsExactly("DIARIA", "DIARIA");
  }

  @ParameterizedTest
  @CsvSource(
      delimiter = '|',
      textBlock =
          """
          RRULE:FREQ=DAILY                                  | DIARIA
          RRULE:FREQ=WEEKLY;BYDAY=MO                        | SEMANAL
          RRULE:FREQ=WEEKLY;WKST=SU;UNTIL=20270301T025959Z  | SEMANAL
          RRULE:FREQ=MONTHLY;COUNT=12                       | MENSAL
          RRULE:FREQ=MONTHLY;BYMONTHDAY=4;INTERVAL=1        | MENSAL
          RRULE:FREQ=YEARLY;BYMONTH=1;BYMONTHDAY=4          | ANUAL
          RRULE:FREQ=WEEKLY;INTERVAL=2                      | PERSONALIZADA
          RRULE:FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR            | PERSONALIZADA
          RRULE:FREQ=DAILY;BYDAY=MO                         | PERSONALIZADA
          RRULE:FREQ=MONTHLY;BYDAY=1MO                      | PERSONALIZADA
          RRULE:FREQ=MONTHLY;BYMONTHDAY=-1                  | PERSONALIZADA
          RRULE:FREQ=MONTHLY;BYMONTHDAY=1,15                | PERSONALIZADA
          RRULE:FREQ=HOURLY                                 | PERSONALIZADA
          RDATE:20270104T120000Z                            | PERSONALIZADA
          """)
  @DisplayName("CA2: a regra criada no Google vira a frequência, ou personalizada")
  void frequencia(String regra, String esperada) {
    calendario.mestres.add(mestre("s", regra));
    calendario.eventos.add(ocorrencia("s", "2027-01-04"));

    assertThat(campo(consultar(SEMANA), "repeticao")).containsExactly(esperada);
  }

  @Test
  @DisplayName("Datas excluídas não mudam a frequência; duas regras são personalizada")
  void variasLinhas() {
    calendario.mestres.add(
        mestre("a", "EXDATE;TZID=America/Sao_Paulo:20270111T090000", "RRULE:FREQ=WEEKLY"));
    calendario.mestres.add(mestre("b", "RRULE:FREQ=WEEKLY", "RRULE:FREQ=MONTHLY"));
    calendario.eventos.add(ocorrencia("a", "2027-01-04"));
    calendario.eventos.add(ocorrencia("b", "2027-01-05"));

    assertThat(campo(consultar(SEMANA), "repeticao")).containsExactly("SEMANAL", "PERSONALIZADA");
  }

  @Test
  @DisplayName("As regras vêm numa consulta só, sem uma chamada por série")
  void regrasEmLote() {
    for (String serie : List.of("a", "b", "c")) {
      calendario.mestres.add(mestre(serie, "RRULE:FREQ=WEEKLY"));
      calendario.eventos.add(ocorrencia(serie, "2027-01-04"));
    }

    consultar(SEMANA);

    assertThat(calendario.pedidos).hasSize(2);
  }

  @Test
  @DisplayName("Sem evento repetido, o Google é consultado uma vez")
  void semSeries() {
    consultar(SEMANA);

    assertThat(calendario.pedidos).hasSize(1);
  }

  @Test
  @DisplayName("CA2: a série que a consulta em lote não traz é buscada pelo id")
  void serieForaDoLote() {
    calendario.mestres.add(mestre("s", "RRULE:FREQ=MONTHLY"));
    calendario.eventos.add(ocorrencia("s", "2027-01-04"));
    calendario.omitirMestresDaLista = true;

    assertThat(campo(consultar(SEMANA), "repeticao")).containsExactly("MENSAL");
    assertThat(calendario.pedidos.getLast().caminho()).endsWith("/events/s");
  }

  @Test
  @DisplayName("Série que já não existe no Google não derruba a consulta")
  void serieSumida() {
    calendario.eventos.add(ocorrencia("s", "2027-01-04"));

    var eventos = consultar(SEMANA);

    assertThat(campo(eventos, "repetido")).containsExactly("true");
    assertThat(campo(eventos, "repeticao")).containsExactly("PERSONALIZADA");
  }
}
