package dev.prumo.agenda;

import static dev.prumo.agenda.EventosDeExemplo.mestre;
import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;

@ExtendWith(OutputCaptureExtension.class)
class LogsDaAgendaTests extends TesteDeEventos {

  @Test
  @DisplayName("Consulta, criação, edição e exclusão são registradas, sem os dados do evento")
  void operacoes(CapturedOutput saida) {
    var resposta = criar(pedido("titulo", "Titulo sigiloso"));
    String id = ler(resposta.body()).get("id").asString();
    consultar(SEMANA);
    assertThat(editar(id, pedido("titulo", "Outro sigiloso")).statusCode()).isEqualTo(200);
    assertThat(excluir(id).statusCode()).isEqualTo(204);

    String registro = " \\(usuário \\d+, id " + id + "\\)";
    assertThat(saida.getAll())
        .containsOnlyOnce("Evento criado (")
        .containsOnlyOnce("Consulta de eventos (usuário ")
        .containsOnlyOnce("Evento editado (")
        .containsOnlyOnce("Evento excluído (")
        .containsPattern("Evento criado" + registro)
        .containsPattern("Evento editado" + registro)
        .containsPattern("Evento excluído" + registro)
        .doesNotContain("sigiloso");
  }

  @Test
  @DisplayName("O id de uma ocorrência vai para o log sem a data que ele carrega")
  void ocorrencia(CapturedOutput saida) {
    calendario.mestres.add(mestre("serie", "RRULE:FREQ=DAILY"));
    calendario.eventos.add(EventosDeExemplo.ocorrencia("serie", "2027-01-04"));
    String id = consultar(SEMANA).getFirst().get("id").asString();
    assertThat(id).contains("_2027");

    assertThat(excluir(id + "?alcance=SOMENTE_ESTE").statusCode()).isEqualTo(204);

    assertThat(saida.getAll())
        .containsPattern("Evento excluído \\(usuário \\d+, id serie\\)")
        .doesNotContain("id serie_");
  }

  @Test
  @DisplayName("A falha do Google deixa um único aviso, e nenhuma escrita registrada")
  void falhaDoGoogle(CapturedOutput saida) {
    calendario.metodoQueFalha = "POST";
    calendario.statusDaFalha = 500;

    assertThat(criar(pedido()).statusCode()).isEqualTo(503);

    assertThat(saida.getAll().lines().filter(l -> l.contains(" WARN ") || l.contains(" ERROR ")))
        .singleElement()
        .asString()
        .contains("Falha ao usar o Google Agenda (status: 500)");
    assertThat(saida).doesNotContain("Evento criado");
  }
}
