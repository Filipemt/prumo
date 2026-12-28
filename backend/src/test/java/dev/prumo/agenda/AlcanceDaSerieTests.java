package dev.prumo.agenda;

import static dev.prumo.agenda.EventosDeExemplo.com;
import static dev.prumo.agenda.EventosDeExemplo.comHorario;
import static dev.prumo.agenda.EventosDeExemplo.mestre;
import static dev.prumo.agenda.EventosDeExemplo.ocorrencia;
import static org.assertj.core.api.Assertions.assertThat;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

/** CA4: a série diária que começa em 4/1 às 9h; o alvo é sempre a ocorrência de 6/1. */
class AlcanceDaSerieTests extends TesteDeEventos {

  private static final String EVENTOS = "/calendar/v3/calendars/primary/events/";
  private static final String ALVO = "s_2027-01-06";

  private final Map<String, Object> serie = mestre("s", "RRULE:FREQ=DAILY");

  @BeforeEach
  void serieDiaria() {
    com(serie, "start", Map.of("dateTime", "2027-01-04T09:00:00-03:00"));
    com(serie, "end", Map.of("dateTime", "2027-01-04T10:00:00-03:00"));
    calendario.mestres.add(serie);
    for (String dia : List.of("2027-01-04", "2027-01-05", "2027-01-06", "2027-01-07")) {
      calendario.eventos.add(ocorrencia("s", dia));
    }
  }

  /** O id que o Prumo escolheu para a série nova. */
  private String idEnviado() {
    return (String) calendario.escritas().getFirst().corpo().get("id");
  }

  private static Map<String, Object> doDia6(Object... campos) {
    var pedido = pedido("inicio", "2027-01-06T09:00", "fim", "2027-01-06T10:00");
    for (int i = 0; i < campos.length; i += 2) {
      pedido.put((String) campos[i], campos[i + 1]);
    }
    return pedido;
  }

  private static Map<String, String> emSaoPaulo(String instante) {
    return Map.of("dateTime", instante, "timeZone", "America/Sao_Paulo");
  }

  /** Na alteração, o formato do dia inteiro vai nulo, para o Google apagá-lo. */
  private static Map<String, String> alteradoEmSaoPaulo(String instante) {
    Map<String, String> ponta = new HashMap<>(emSaoPaulo(instante));
    ponta.put("date", null);
    return ponta;
  }

  @Test
  @DisplayName("CA4: editar somente este muda só a ocorrência")
  void editarSomenteEste() {
    var resposta = editar(ALVO + "?alcance=SOMENTE_ESTE", doDia6("titulo", "Só hoje"));

    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(200);
    assertThat(calendario.escritas()).hasSize(1);
    var escrita = calendario.escritas().getFirst();
    assertThat(escrita.metodo()).isEqualTo("PATCH");
    assertThat(escrita.caminho()).isEqualTo(EVENTOS + ALVO);
    assertThat(escrita.corpo()).containsEntry("summary", "Só hoje").doesNotContainKey("recurrence");
    assertThat(serie).containsEntry("summary", "Evento s");
    var evento = ler(resposta.body());
    assertThat(evento.get("id").asString()).isEqualTo(ALVO);
    assertThat(evento.get("repetido").asBoolean()).isTrue();
    assertThat(evento.get("repeticao").asString()).isEqualTo("DIARIA");
  }

  @Test
  @DisplayName("CA4: excluir somente este cancela só a ocorrência")
  void excluirSomenteEste() {
    assertThat(excluir(ALVO + "?alcance=SOMENTE_ESTE").statusCode()).isEqualTo(204);

    assertThat(calendario.escritas())
        .singleElement()
        .satisfies(escrita -> {
          assertThat(escrita.metodo()).isEqualTo("DELETE");
          assertThat(escrita.caminho()).isEqualTo(EVENTOS + ALVO);
        });
  }

  @Test
  @DisplayName("CA4: excluir todos apaga a série")
  void excluirTodos() {
    assertThat(excluir(ALVO + "?alcance=TODOS").statusCode()).isEqualTo(204);

    assertThat(calendario.escritas())
        .singleElement()
        .satisfies(escrita -> assertThat(escrita.caminho()).isEqualTo(EVENTOS + "s"));
  }

  @Test
  @DisplayName("CA4: editar todos só os textos não desloca a série")
  void editarTodosSemMudarHorario() {
    var resposta = editar(ALVO + "?alcance=TODOS", doDia6("titulo", "Novo"));

    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(200);
    assertThat(calendario.escritas()).singleElement();
    var escrita = calendario.escritas().getFirst();
    assertThat(escrita.caminho()).isEqualTo(EVENTOS + "s");
    assertThat(escrita.corpo())
        .containsEntry("summary", "Novo")
        .doesNotContainKeys("start", "end", "recurrence");
  }

  @Test
  @DisplayName("CA4: mudar o horário de todos desloca a série a partir do primeiro dia dela")
  void editarTodosMudandoHorario() {
    var resposta =
        editar(
            ALVO + "?alcance=TODOS",
            doDia6("inicio", "2027-01-06T14:00", "fim", "2027-01-06T16:00"));

    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(200);
    assertThat(calendario.escritas().getFirst().corpo())
        .containsEntry("start", alteradoEmSaoPaulo("2027-01-04T14:00:00-03:00"))
        .containsEntry("end", alteradoEmSaoPaulo("2027-01-04T16:00:00-03:00"));
  }

  @Test
  @DisplayName("CA4: excluir este e os seguintes encerra a série antes dele")
  void excluirSeguintes() {
    assertThat(excluir(ALVO + "?alcance=ESTE_E_SEGUINTES").statusCode()).isEqualTo(204);

    assertThat(calendario.escritas()).singleElement();
    var escrita = calendario.escritas().getFirst();
    assertThat(escrita.metodo()).isEqualTo("PATCH");
    assertThat(escrita.caminho()).isEqualTo(EVENTOS + "s");
    // Um segundo antes das 9h de São Paulo, em UTC.
    assertThat(escrita.corpo())
        .containsOnly(Map.entry("recurrence", List.of("RRULE:FREQ=DAILY;UNTIL=20270106T115959Z")));
  }

  @Test
  @DisplayName("CA4: editar este e os seguintes cria a série nova e encerra a antiga")
  void editarSeguintes() {
    var resposta = editar(ALVO + "?alcance=ESTE_E_SEGUINTES", doDia6("titulo", "Daqui em diante"));

    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(200);
    assertThat(calendario.escritas()).extracting("metodo").containsExactly("POST", "PATCH");
    assertThat(calendario.escritas().getFirst().corpo())
        .containsEntry("summary", "Daqui em diante")
        .containsEntry("start", emSaoPaulo("2027-01-06T09:00:00-03:00"))
        .containsEntry("recurrence", List.of("RRULE:FREQ=DAILY"));
    assertThat(calendario.escritas().getLast().corpo())
        .containsOnly(Map.entry("recurrence", List.of("RRULE:FREQ=DAILY;UNTIL=20270106T115959Z")));
    assertThat(serie).containsEntry("summary", "Evento s");
    assertThat(ler(resposta.body()).get("id").asString()).isEqualTo(idEnviado());
    assertThat(ler(resposta.body()).get("repeticao").asString()).isEqualTo("DIARIA");
  }

  @Test
  @DisplayName("CA4: a série com número de vezes continua com as que faltam")
  void seguintesComContagem() {
    com(serie, "recurrence", List.of("RRULE:FREQ=DAILY;COUNT=10"));

    assertThat(editar(ALVO + "?alcance=ESTE_E_SEGUINTES", doDia6()).statusCode()).isEqualTo(200);

    assertThat(calendario.escritas().getFirst().corpo())
        .containsEntry("recurrence", List.of("RRULE:FREQ=DAILY;COUNT=8"));
    assertThat(calendario.escritas().getLast().corpo())
        .containsEntry("recurrence", List.of("RRULE:FREQ=DAILY;UNTIL=20270106T115959Z"));
  }

  @ParameterizedTest
  @ValueSource(strings = {"ESTE_E_SEGUINTES", "TODOS"})
  @DisplayName("CA4: a partir da primeira ocorrência, os dois alcances mudam a série inteira")
  void primeiraOcorrencia(String alcance) {
    assertThat(excluir("s_2027-01-04?alcance=" + alcance).statusCode()).isEqualTo(204);

    assertThat(calendario.escritas())
        .singleElement()
        .satisfies(escrita -> {
          assertThat(escrita.metodo()).isEqualTo("DELETE");
          assertThat(escrita.caminho()).isEqualTo(EVENTOS + "s");
        });
  }

  @Test
  @DisplayName("Se a série antiga não puder ser encerrada, a nova é desfeita")
  void desfazSeguintes() {
    calendario.metodoQueFalha = "PATCH";
    calendario.statusDaFalha = 500;

    var resposta = editar(ALVO + "?alcance=ESTE_E_SEGUINTES", doDia6());

    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(503);
    assertThat(calendario.escritas())
        .extracting("metodo")
        .containsExactly("POST", "PATCH", "DELETE");
    assertThat(calendario.escritas().getLast().caminho()).isEqualTo(EVENTOS + idEnviado());
  }

  @Test
  @DisplayName("Evento repetido sem alcance é recusado sem escrever")
  void semAlcance() {
    for (var resposta : List.of(excluir(ALVO), editar(ALVO, doDia6()), excluir("s"))) {
      assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(400);
      assertThat(ler(resposta.body()).get("erros").has("alcance")).isTrue();
    }
    assertThat(calendario.escritas()).isEmpty();
  }

  @Test
  @DisplayName("Alcance desconhecido é recusado")
  void alcanceDesconhecido() {
    var resposta = excluir(ALVO + "?alcance=ALGUNS");

    assertThat(resposta.statusCode()).isEqualTo(400);
    assertThat(ler(resposta.body()).get("erros").get("alcance").asString())
        .isEqualTo("Valor inválido.");
    assertThat(calendario.pedidos).isEmpty();
  }

  @ParameterizedTest
  @ValueSource(strings = {"SOMENTE_ESTE", "ESTE_E_SEGUINTES"})
  @DisplayName("O id da série não aceita alcance parcial")
  void idDaSerie(String alcance) {
    assertThat(excluir("s?alcance=" + alcance).statusCode()).isEqualTo(400);

    assertThat(calendario.escritas()).isEmpty();
  }

  @Test
  @DisplayName("Mudar a repetição de uma só ocorrência é recusado")
  void repeticaoDeUma() {
    var resposta = editar(ALVO + "?alcance=SOMENTE_ESTE", doDia6("repeticao", "SEMANAL"));

    assertThat(resposta.statusCode()).isEqualTo(400);
    assertThat(ler(resposta.body()).get("erros").has("repeticao")).isTrue();
    assertThat(calendario.escritas()).isEmpty();
  }

  @Test
  @DisplayName("Mudar a repetição de todos troca a regra")
  void trocaRepeticao() {
    assertThat(editar(ALVO + "?alcance=TODOS", doDia6("repeticao", "SEMANAL")).statusCode())
        .isEqualTo(200);

    assertThat(calendario.escritas().getFirst().corpo())
        .containsEntry("recurrence", List.of("RRULE:FREQ=WEEKLY"));
  }

  @Test
  @DisplayName("Evento avulso ignora o alcance e pode passar a repetir")
  void avulso() {
    calendario.eventos.add(
        comHorario("a", "2027-01-08T09:00:00-03:00", "2027-01-08T10:00:00-03:00"));

    var resposta =
        editar(
            "a?alcance=TODOS",
            pedido("inicio", "2027-01-08T09:00", "fim", "2027-01-08T10:00", "repeticao", "MENSAL"));

    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(200);
    assertThat(calendario.escritas().getFirst().caminho()).isEqualTo(EVENTOS + "a");
    assertThat(calendario.escritas().getFirst().corpo())
        .containsEntry("recurrence", List.of("RRULE:FREQ=MONTHLY"));
  }
}
