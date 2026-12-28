package dev.prumo.agenda;

import static dev.prumo.agenda.EventosDeExemplo.com;
import static dev.prumo.agenda.EventosDeExemplo.mestre;
import static dev.prumo.agenda.EventosDeExemplo.ocorrencia;
import static org.assertj.core.api.Assertions.assertThat;

import java.net.http.HttpResponse;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

/**
 * "Este e os seguintes" com ocorrências que já tinham sido mexidas. A série é semanal, às segundas
 * de 9h, a partir de 4/1/2027.
 */
class SeguintesDaSerieTests extends TesteDeEventos {

  private final Map<String, Object> serie = mestre("s", "RRULE:FREQ=WEEKLY");

  @BeforeEach
  void serieSemanal() {
    com(serie, "start", Map.of("dateTime", "2027-01-04T09:00:00-03:00"));
    com(serie, "end", Map.of("dateTime", "2027-01-04T10:00:00-03:00"));
    calendario.mestres.add(serie);
    for (String dia : List.of("2027-01-04", "2027-01-11", "2027-01-18", "2027-01-25")) {
      calendario.eventos.add(ocorrencia("s", dia));
    }
  }

  private static Map<String, Object> em(String inicio, String fim, Object... campos) {
    var pedido = pedido("titulo", "Outro", "inicio", inicio, "fim", fim);
    if (inicio.length() == 10) {
      pedido.put("diaInteiro", true);
    }
    for (int i = 0; i < campos.length; i += 2) {
      pedido.put((String) campos[i], campos[i + 1]);
    }
    return pedido;
  }

  private void deDiaInteiro() {
    com(serie, "start", Map.of("date", "2027-01-04"));
    com(serie, "end", Map.of("date", "2027-01-05"));
    for (var item : calendario.eventos) {
      String dia = ((String) item.get("id")).substring(2);
      String seguinte = java.time.LocalDate.parse(dia).plusDays(1).toString();
      com(item, "start", Map.of("date", dia));
      com(item, "end", Map.of("date", seguinte));
      com(item, "originalStartTime", Map.of("date", dia));
    }
  }

  private void mover(String id, String inicio, String fim) {
    var resposta = editar(id + "?alcance=SOMENTE_ESTE", em(inicio, fim));
    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(200);
    calendario.pedidos.clear();
  }

  private void apagar(String id) {
    assertThat(excluir(id + "?alcance=SOMENTE_ESTE").statusCode()).isEqualTo(204);
    calendario.pedidos.clear();
  }

  private void ok(HttpResponse<String> resposta) {
    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(200);
  }

  private Map<String, Object> enviado() {
    return calendario.escritas().getFirst().corpo();
  }

  private String idNovo() {
    return (String) enviado().get("id");
  }

  @SuppressWarnings("unchecked")
  private static String comeco(Object ponta) {
    var mapa = (Map<String, String>) ponta;
    return mapa.get("date") != null ? mapa.get("date") : mapa.get("dateTime").substring(0, 16);
  }

  @ParameterizedTest
  @CsvSource({
    "false, 2027-01-20T09:00, 2027-01-20T10:00, 2027-01-18T09:00",
    "false, 2027-01-18T15:00, 2027-01-18T16:00, 2027-01-18T09:00",
    "true, 2027-01-20, 2027-01-20, 2027-01-18"
  })
  @DisplayName("CA4: a ocorrência movida fica onde está, e a série continua no lugar dela")
  void movida(boolean diaInteiro, String inicio, String fim, String lugar) {
    if (diaInteiro) {
      deDiaInteiro();
    }
    mover("s_2027-01-18", inicio, fim);

    var resposta = editar("s_2027-01-18?alcance=ESTE_E_SEGUINTES", em(inicio, fim));

    ok(resposta);
    assertThat(ler(resposta.body()).get("inicio").asString()).startsWith(inicio);
    assertThat(calendario.escritas())
        .extracting("metodo")
        .containsExactly("POST", "PATCH", "PATCH");
    // A série nova começa no lugar da série; só a escolhida vai para o horário enviado.
    assertThat(comeco(enviado().get("start"))).isEqualTo(lugar);
    assertThat(comeco(calendario.achar(idNovo() + "_0").get("start"))).isEqualTo(inicio);
    assertThat(calendario.achar(idNovo() + "_0")).containsEntry("summary", "Outro");
  }

  @Test
  @DisplayName("Mudar o horário da ocorrência movida leva a série nova para o horário enviado")
  void movidaEMudada() {
    mover("s_2027-01-18", "2027-01-20T09:00", "2027-01-20T10:00");

    ok(editar("s_2027-01-18?alcance=ESTE_E_SEGUINTES", em("2027-01-21T11:00", "2027-01-21T12:00")));

    assertThat(calendario.escritas()).extracting("metodo").containsExactly("POST", "PATCH");
    assertThat(comeco(enviado().get("start"))).isEqualTo("2027-01-21T11:00");
  }

  @Test
  @DisplayName("Primeira ocorrência movida: a série nova substitui a antiga")
  void primeiraMovida() {
    mover("s_2027-01-04", "2027-01-06T09:00", "2027-01-06T10:00");

    var resposta =
        editar("s_2027-01-04?alcance=ESTE_E_SEGUINTES", em("2027-01-06T09:00", "2027-01-06T10:00"));

    ok(resposta);
    assertThat(calendario.escritas())
        .extracting("metodo")
        .containsExactly("POST", "PATCH", "DELETE");
    assertThat(comeco(enviado().get("start"))).isEqualTo("2027-01-04T09:00");
    assertThat(comeco(calendario.achar(idNovo() + "_0").get("start")))
        .isEqualTo("2027-01-06T09:00");
    assertThat(serie).containsEntry("status", "cancelled");
  }

  @ParameterizedTest(name = "{0} {2}")
  @CsvSource(
      delimiter = '|',
      textBlock =
          """
          2027-01-11T09:00 | 2027-01-11T10:00 |            | EXDATE;TZID=America/Sao_Paulo:20270125T090000
          2027-01-11T14:00 | 2027-01-11T15:00 |            | EXDATE;TZID=America/Sao_Paulo:20270125T140000
          2027-01-12T09:00 | 2027-01-12T10:00 |            | EXDATE;TZID=America/Sao_Paulo:20270126T090000
          2027-01-11T09:00 | 2027-01-11T10:00 | DIARIA     | EXDATE;TZID=America/Sao_Paulo:20270125T090000
          """)
  @DisplayName("CA4: a ocorrência excluída depois do corte não volta")
  void excluidaDepois(String inicio, String fim, String repeticao, String exclusao) {
    apagar("s_2027-01-04");
    apagar("s_2027-01-25");

    ok(editar("s_2027-01-11?alcance=ESTE_E_SEGUINTES", em(inicio, fim, "repeticao", repeticao)));

    assertThat((List<?>) enviado().get("recurrence"))
        .hasSize(2)
        .satisfies(linhas -> assertThat(linhas.get(1)).isEqualTo(exclusao));
  }

  @Test
  @DisplayName("Dia inteiro: a excluída também não volta")
  void excluidaDeDiaInteiro() {
    deDiaInteiro();
    apagar("s_2027-01-25");

    ok(editar("s_2027-01-11?alcance=ESTE_E_SEGUINTES", em("2027-01-11", "2027-01-11")));

    assertThat(enviado())
        .containsEntry("recurrence", List.of("RRULE:FREQ=WEEKLY", "EXDATE;VALUE=DATE:20270125"));
  }

  @Test
  @DisplayName("Regra personalizada: mudar o dia não desalinha a data excluída")
  void excluidaEmRegraPersonalizada() {
    com(serie, "recurrence", List.of("RRULE:FREQ=WEEKLY;BYDAY=MO,WE"));
    apagar("s_2027-01-25");

    ok(editar("s_2027-01-11?alcance=ESTE_E_SEGUINTES", em("2027-01-12T14:00", "2027-01-12T15:00")));

    assertThat(enviado())
        .containsEntry(
            "recurrence",
            List.of(
                "RRULE:FREQ=WEEKLY;BYDAY=MO,WE", "EXDATE;TZID=America/Sao_Paulo:20270125T140000"));
  }

  @Test
  @DisplayName("Série com número de vezes: a excluída conta e não volta")
  void excluidaComContagem() {
    com(serie, "recurrence", List.of("RRULE:FREQ=WEEKLY;COUNT=4"));
    apagar("s_2027-01-04");
    apagar("s_2027-01-25");

    ok(editar("s_2027-01-11?alcance=ESTE_E_SEGUINTES", em("2027-01-11T09:00", "2027-01-11T10:00")));

    assertThat(enviado())
        .containsEntry(
            "recurrence",
            List.of("RRULE:FREQ=WEEKLY;COUNT=3", "EXDATE;TZID=America/Sao_Paulo:20270125T090000"));
  }

  @ParameterizedTest(name = "{0} para {2}")
  @CsvSource({
    "DAILY, 2027-01-25, 2027-01-13T09:00, 20270125T090000",
    "DAILY, 2027-01-25, 2027-01-13T14:00, 20270125T140000",
    "WEEKLY, 2027-01-25, 2027-01-18T09:00, 20270125T090000",
    "MONTHLY, 2027-03-11, 2027-02-11T09:00, 20270311T090000",
    "MONTHLY, 2027-03-11, 2027-01-12T09:00, 20270312T090000",
    "YEARLY, 2029-01-11, 2027-01-12T09:00, 20290112T090000"
  })
  @DisplayName("Mudar a data não traz de volta o dia excluído: ele fica no período dele")
  void excluidaNoPeriodo(String frequencia, String excluida, String inicio, String esperada) {
    com(serie, "recurrence", List.of("RRULE:FREQ=" + frequencia));
    if (!excluida.equals("2027-01-25")) {
      calendario.eventos.add(ocorrencia("s", excluida));
    }
    apagar("s_" + excluida);

    var fim = inicio.substring(0, 11) + "23:00";
    ok(editar("s_2027-01-11?alcance=ESTE_E_SEGUINTES", em(inicio, fim)));

    assertThat((List<?>) enviado().get("recurrence"))
        .satisfies(linhas ->
            assertThat(linhas.get(1)).isEqualTo("EXDATE;TZID=America/Sao_Paulo:" + esperada));
  }

  @ParameterizedTest(name = "{0}: {1} para {2}")
  @CsvSource({
    // frequência trocada: a data excluída fica
    "2027-01-11, 2027-01-12T09:00, MENSAL, 2027-01-25, 20270125T090000",
    // semana de domingo a sábado
    "2027-01-10, 2027-01-11T09:00, , 2027-01-24, 20270125T090000",
    "2027-01-11, 2027-01-10T09:00, , 2027-01-25, 20270124T090000"
  })
  @DisplayName("A exclusão nunca cai no início da série nova nem noutra semana")
  void excluidaNaSemanaCerta(
      String lugar, String inicio, String repeticao, String excluida, String esperada) {
    if (lugar.equals("2027-01-10")) {
      // A série passa a ser aos domingos.
      com(serie, "start", Map.of("dateTime", "2027-01-03T09:00:00-03:00"));
      com(serie, "end", Map.of("dateTime", "2027-01-03T10:00:00-03:00"));
      calendario.eventos.clear();
      for (String dia : List.of("2027-01-03", "2027-01-10", "2027-01-17", "2027-01-24")) {
        calendario.eventos.add(ocorrencia("s", dia));
      }
    }
    apagar("s_" + excluida);

    var fim = inicio.substring(0, 11) + "10:00";
    ok(editar("s_" + lugar + "?alcance=ESTE_E_SEGUINTES", em(inicio, fim, "repeticao", repeticao)));

    assertThat((List<?>) enviado().get("recurrence"))
        .satisfies(linhas ->
            assertThat(linhas.get(1)).isEqualTo("EXDATE;TZID=America/Sao_Paulo:" + esperada));
  }

  @Test
  @DisplayName("Levar a escolhida para o dia excluído não a faz sumir")
  void sobreAExcluida() {
    apagar("s_2027-01-25");

    ok(editar("s_2027-01-11?alcance=ESTE_E_SEGUINTES", em("2027-01-25T09:00", "2027-01-25T10:00")));

    assertThat(enviado()).containsEntry("recurrence", List.of("RRULE:FREQ=WEEKLY"));
  }

  @ParameterizedTest
  @CsvSource({
    "false, 2027-01-13T09:00, 2027-01-11T09:00",
    "false, 2027-01-11T15:00, 2027-01-11T09:00",
    "true, 2027-01-13, 2027-01-11"
  })
  @DisplayName("Todos: devolver a movida ao lugar não desloca a série")
  void devolverComTodos(boolean diaInteiro, String movida, String lugar) {
    if (diaInteiro) {
      deDiaInteiro();
    }
    var fim = diaInteiro ? movida : movida.substring(0, 11) + "23:00";
    mover("s_2027-01-11", movida, fim);
    var fimDoLugar = diaInteiro ? lugar : lugar.substring(0, 11) + "10:00";

    var resposta = editar("s_2027-01-11?alcance=TODOS", em(lugar, fimDoLugar));

    ok(resposta);
    assertThat(ler(resposta.body()).get("inicio").asString()).startsWith(lugar);
    assertThat(calendario.escritas()).hasSize(2);
    assertThat(enviado()).doesNotContainKeys("start", "end", "recurrence");
    assertThat(comeco(calendario.achar("s_2027-01-11").get("start"))).isEqualTo(lugar);
  }

  @ParameterizedTest
  @CsvSource({"s_2027-01-04, 2027-01-04", "s_2027-01-11, 2027-01-11"})
  @DisplayName("Dia inteiro: devolver a movida ao lugar, primeira ou do meio, não desloca a série")
  void devolverDiaInteiro(String id, String lugar) {
    deDiaInteiro();
    var movido = java.time.LocalDate.parse(lugar).plusDays(2).toString();
    mover(id, movido, movido);

    var resposta = editar(id + "?alcance=ESTE_E_SEGUINTES", em(lugar, lugar));

    ok(resposta);
    assertThat(ler(resposta.body()).get("inicio").asString()).isEqualTo(lugar);
    assertThat(comeco(enviado().get("start"))).isEqualTo(lugar);
    assertThat(calendario.achar(idNovo() + "_0")).isNull();
  }

  @ParameterizedTest(name = "atual até {0}h, enviado até {1}h: série até {2}h")
  @CsvSource({"11, 11, 10", "11, 12, 12", "10, 12, 12", "11, 10, 10"})
  @DisplayName("A duração segue a mesma regra: só vale para as seguintes se o dono a mudou")
  void duracao(int atual, int enviado, int esperado) {
    mover("s_2027-01-11", "2027-01-13T09:00", "2027-01-13T" + atual + ":00");

    ok(
        editar(
            "s_2027-01-11?alcance=ESTE_E_SEGUINTES",
            em("2027-01-13T09:00", "2027-01-13T" + enviado + ":00")));

    assertThat(comeco(enviado().get("start"))).isEqualTo("2027-01-11T09:00");
    assertThat(comeco(enviado().get("end"))).isEqualTo("2027-01-11T" + esperado + ":00");
  }

  @ParameterizedTest(name = "movida para {0}, enviado {1}: série em {2}")
  @CsvSource({
    "2027-01-13T09:00, 2027-01-11T11:00, 2027-01-04T11:00",
    "2027-01-11T15:00, 2027-01-12T15:00, 2027-01-05T09:00",
    "2027-01-13T09:00, 2027-01-13T11:00, 2027-01-04T11:00"
  })
  @DisplayName("Todos: a série recebe só o que o dono mudou na ocorrência movida")
  void movidaComTodos(String movida, String enviadoPeloDono, String serieEsperada) {
    var hora = Integer.parseInt(enviadoPeloDono.substring(11, 13));
    var fim = enviadoPeloDono.substring(0, 11) + (hora + 1) + ":00";
    var fimMovido =
        movida.substring(0, 11) + (Integer.parseInt(movida.substring(11, 13)) + 1) + ":00";
    mover("s_2027-01-11", movida, fimMovido);

    ok(editar("s_2027-01-11?alcance=TODOS", em(enviadoPeloDono, fim)));

    assertThat(comeco(calendario.achar("s").get("start"))).isEqualTo(serieEsperada);
    assertThat(calendario.escritas()).hasSize(1);
  }
}
