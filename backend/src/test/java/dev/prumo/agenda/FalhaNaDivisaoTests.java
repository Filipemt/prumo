package dev.prumo.agenda;

import static dev.prumo.agenda.EventosDeExemplo.com;
import static dev.prumo.agenda.EventosDeExemplo.mestre;
import static dev.prumo.agenda.EventosDeExemplo.ocorrencia;
import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

/** "Este e os seguintes" são várias escritas: nenhuma falha no meio pode perder ou duplicar. */
class FalhaNaDivisaoTests extends TesteDeEventos {

  private final Map<String, Object> serie = mestre("s", "RRULE:FREQ=WEEKLY");

  @BeforeEach
  void serieSemanal() {
    com(serie, "start", Map.of("dateTime", "2027-01-04T09:00:00-03:00"));
    com(serie, "end", Map.of("dateTime", "2027-01-04T10:00:00-03:00"));
    calendario.mestres.add(serie);
    calendario.eventos.add(ocorrencia("s", "2027-01-04"));
    calendario.eventos.add(ocorrencia("s", "2027-01-11"));
  }

  private int editarDoDia11() {
    var pedido = pedido("inicio", "2027-01-11T09:00", "fim", "2027-01-11T10:00");
    return editar("s_2027-01-11?alcance=ESTE_E_SEGUINTES", pedido).statusCode();
  }

  private Map<String, Object> nova() {
    return calendario.achar((String) calendario.escritas().getFirst().corpo().get("id"));
  }

  private List<String> metodos() {
    return calendario.escritas().stream().map(CalendarioSimulado.Pedido::metodo).toList();
  }

  @Test
  @DisplayName("A série nova gravada sem resposta é apagada pelo id, e repetir não duplica")
  void respostaPerdidaAoCriar() {
    calendario.quebra = p -> p.metodo().equals("POST");
    calendario.gravaAntesDeQuebrar = true;

    assertThat(editarDoDia11()).isEqualTo(503);

    assertThat(metodos()).containsExactly("POST", "DELETE");
    assertThat(nova()).containsEntry("status", "cancelled");
    assertThat(serie).containsEntry("recurrence", List.of("RRULE:FREQ=WEEKLY"));

    calendario.quebra = null;
    assertThat(editarDoDia11()).isEqualTo(200);
    assertThat(calendario.mestres.stream().filter(m -> !"cancelled".equals(m.get("status"))))
        .hasSize(2);
  }

  @Test
  @DisplayName("A série nova que o Google demora a confirmar também é apagada")
  void respostaDemoradaAoCriar() {
    calendario.atrasoDaRespostaAoCriar = 2000;

    assertThat(editarDoDia11()).isEqualTo(503);

    assertThat(metodos()).containsExactly("POST", "DELETE");
    assertThat(nova()).containsEntry("status", "cancelled");
  }

  @Test
  @DisplayName("Na dúvida ficam as duas: o encerramento gravado sem resposta não apaga a nova")
  void respostaPerdidaAoEncerrar() {
    calendario.quebra = p -> p.metodo().equals("PATCH");
    calendario.gravaAntesDeQuebrar = true;

    assertThat(editarDoDia11()).isEqualTo(503);

    assertThat(metodos()).containsExactly("POST", "PATCH");
    assertThat(nova()).containsEntry("status", "confirmed");
  }

  @Test
  @DisplayName("Na dúvida ficam as duas: sem conseguir reler a antiga, a nova não é apagada")
  void semReleitura() {
    calendario.quebra =
        p ->
            p.metodo().equals("PATCH")
                || p.metodo().equals("GET")
                    && p.caminho().endsWith("/events/s")
                    && calendario.escritas().size() > 1;

    assertThat(editarDoDia11()).isEqualTo(503);

    assertThat(metodos()).containsExactly("POST", "PATCH");
  }

  @Test
  @DisplayName("Primeira ocorrência: a antiga apagada sem resposta não leva a nova junto")
  void respostaPerdidaAoApagarAAntiga() {
    calendario.quebra = p -> p.metodo().equals("DELETE");
    calendario.gravaAntesDeQuebrar = true;
    var pedido = pedido("inicio", "2027-01-04T11:00", "fim", "2027-01-04T12:00");

    assertThat(editar("s_2027-01-04?alcance=ESTE_E_SEGUINTES", pedido).statusCode()).isEqualTo(503);

    assertThat(metodos()).containsExactly("POST", "DELETE");
    assertThat(nova()).containsEntry("status", "confirmed");
  }

  @Test
  @DisplayName("Se a escolhida não puder ser ajustada, a nova é desfeita e a antiga fica inteira")
  void falhaAoAjustarAEscolhida() {
    com(calendario.eventos.getLast(), "start", Map.of("dateTime", "2027-01-13T09:00:00-03:00"));
    com(calendario.eventos.getLast(), "end", Map.of("dateTime", "2027-01-13T10:00:00-03:00"));
    calendario.quebra = p -> p.metodo().equals("PATCH") && p.caminho().endsWith("_0");

    var pedido = pedido("inicio", "2027-01-13T09:00", "fim", "2027-01-13T10:00");
    assertThat(editar("s_2027-01-11?alcance=ESTE_E_SEGUINTES", pedido).statusCode()).isEqualTo(503);

    assertThat(metodos()).containsExactly("POST", "PATCH", "DELETE");
    assertThat(serie).containsEntry("recurrence", List.of("RRULE:FREQ=WEEKLY"));
  }
}
