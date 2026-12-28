package dev.prumo.agenda;

import static dev.prumo.agenda.EventosDeExemplo.com;
import static dev.prumo.agenda.EventosDeExemplo.comHorario;
import static org.assertj.core.api.Assertions.assertThat;

import java.net.http.HttpResponse;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;

/** CA7, CA8 e CA9. */
class RecusasDeEscritaTests extends TesteDeEventos {

  private final Map<String, Object> evento =
      comHorario("e", "2027-01-04T09:00:00-03:00", "2027-01-04T10:00:00-03:00");

  private final List<Map<String, Object>> convidados =
      List.of(Map.of("email", "convidada@example.com", "responseStatus", "accepted"));

  @BeforeEach
  void cadastrar() {
    calendario.eventos.add(evento);
  }

  private void recusado(HttpResponse<String> resposta, int status, String codigo) {
    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(status);
    assertThat(ler(resposta.body()).get("codigo").asString()).isEqualTo(codigo);
    assertThat(ler(resposta.body()).get("detail").asString()).isNotBlank();
    assertThat(resposta.body()).doesNotContain("segredo");
  }

  @Test
  @DisplayName("CA7: o evento organizado por outra pessoa não é editado nem excluído")
  void deOutraPessoa() {
    com(evento, "organizer", Map.of("email", "outra@example.com"));

    recusado(editar("e", pedido()), 403, "EVENTO_SOMENTE_LEITURA");
    recusado(excluir("e"), 403, "EVENTO_SOMENTE_LEITURA");
    assertThat(calendario.escritas()).isEmpty();
  }

  @Test
  @DisplayName("CA8: editar mantém os convidados e pede ao Google que os avise")
  void editarComConvidados() {
    com(evento, "attendees", convidados);

    assertThat(editar("e", pedido("titulo", "Remarcada")).statusCode()).isEqualTo(200);

    var escrita = calendario.escritas().getFirst();
    assertThat(escrita.metodo()).isEqualTo("PATCH");
    assertThat(escrita.parametros()).containsEntry("sendUpdates", "all");
    assertThat(escrita.corpo()).doesNotContainKeys("attendees", "reminders", "conferenceData");
    assertThat(evento).containsEntry("attendees", convidados);
  }

  @Test
  @DisplayName("CA8: excluir também pede o aviso")
  void excluirComConvidados() {
    com(evento, "attendees", convidados);

    assertThat(excluir("e").statusCode()).isEqualTo(204);

    assertThat(calendario.escritas().getFirst().parametros()).containsEntry("sendUpdates", "all");
  }

  @Test
  @DisplayName("CA8: a série nova de este e os seguintes leva os convidados e o Meet")
  void serieNovaComConvidados() {
    var serie = EventosDeExemplo.mestre("s", "RRULE:FREQ=DAILY");
    com(serie, "attendees", convidados);
    com(serie, "conferenceData", Map.of("conferenceId", "sala-ficticia"));
    com(serie, "reminders", Map.of("useDefault", false));
    calendario.mestres.add(serie);
    calendario.eventos.add(EventosDeExemplo.ocorrencia("s", "2027-01-06"));

    var pedido = pedido("inicio", "2027-01-06T09:00", "fim", "2027-01-06T10:00");
    assertThat(editar("s_2027-01-06?alcance=ESTE_E_SEGUINTES", pedido).statusCode()).isEqualTo(200);

    var nova = calendario.escritas().getFirst();
    assertThat(nova.parametros())
        .containsEntry("sendUpdates", "all")
        .containsEntry("conferenceDataVersion", "1");
    assertThat(nova.corpo())
        .containsEntry("attendees", convidados)
        .containsEntry("conferenceData", Map.of("conferenceId", "sala-ficticia"))
        .containsEntry("reminders", Map.of("useDefault", false))
        .doesNotContainKeys("organizer", "status", "originalStartTime");
    // Id escolhido pelo Prumo, não o da série antiga, no alfabeto que o Google aceita.
    assertThat((String) nova.corpo().get("id")).matches("[0-9a-f]{32}");
  }

  @Test
  @DisplayName("Editar apaga a cor, o local e a descrição que vierem vazios")
  void limpaCampos() {
    com(evento, "colorId", "3");
    com(evento, "location", "Sala");
    com(evento, "description", "Pauta");

    var resposta = editar("e", pedido("cor", null, "local", "", "descricao", null));

    assertThat(resposta.statusCode()).isEqualTo(200);
    assertThat(evento).doesNotContainKeys("colorId", "location", "description");
  }

  @Test
  @DisplayName("Editar troca horário por dia inteiro")
  void paraDiaInteiro() {
    var pedido = pedido("diaInteiro", true, "inicio", "2027-01-04", "fim", "2027-01-05");

    var resposta = editar("e", pedido);

    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(200);
    assertThat(evento)
        .containsEntry("start", Map.of("date", "2027-01-04"))
        .containsEntry("end", Map.of("date", "2027-01-06"));
  }

  @ParameterizedTest
  @ValueSource(strings = {"sumido", "e"})
  @DisplayName("CA9: o evento que não existe mais dá erro claro")
  void naoExiste(String id) {
    com(evento, "status", "cancelled");

    recusado(editar(id, pedido()), 404, "EVENTO_NAO_ENCONTRADO");
    recusado(excluir(id), 404, "EVENTO_NAO_ENCONTRADO");
    assertThat(calendario.escritas()).isEmpty();
  }

  @ParameterizedTest
  @ValueSource(ints = {404, 410})
  @DisplayName("CA9: o evento que some entre a leitura e a escrita também")
  void sumiuNaEscrita(int status) {
    calendario.statusDaFalha = status;
    calendario.metodoQueFalha = "PATCH";
    recusado(editar("e", pedido()), 404, "EVENTO_NAO_ENCONTRADO");

    calendario.metodoQueFalha = "DELETE";
    recusado(excluir("e"), 404, "EVENTO_NAO_ENCONTRADO");
  }

  @ParameterizedTest
  @CsvSource({"GET,500", "PATCH,500", "PATCH,403", "DELETE,503", "DELETE,400"})
  @DisplayName("CA9: falha do Google vira erro claro, sem assumir que salvou")
  void falha(String metodo, int status) {
    calendario.metodoQueFalha = metodo;
    calendario.statusDaFalha = status;

    var resposta = "DELETE".equals(metodo) ? excluir("e") : editar("e", pedido());

    recusado(resposta, 503, "GOOGLE_INDISPONIVEL");
  }

  @Test
  @DisplayName("CA9: falha ao criar também")
  void falhaAoCriar() {
    calendario.metodoQueFalha = "POST";
    calendario.statusDaFalha = 404;

    recusado(criar(pedido()), 503, "GOOGLE_INDISPONIVEL");
  }

  @Test
  @DisplayName("CA9: Google lento na escrita é falha")
  void lento() {
    calendario.atrasoEmMillis = 2000;

    recusado(criar(pedido()), 503, "GOOGLE_INDISPONIVEL");
  }

  @Test
  @DisplayName("O acesso recusado é renovado e a escrita acontece uma vez")
  void acessoRenovado() {
    calendario.recusas = 1;

    assertThat(criar(pedido()).statusCode()).isEqualTo(201);

    assertThat(calendario.escritas()).hasSize(2);
    assertThat(calendario.escritas().getLast().token())
        .isNotEqualTo(calendario.escritas().getFirst().token());
    assertThat(calendario.eventos).hasSize(2);
  }
}
