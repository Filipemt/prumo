package dev.prumo.agenda;

import static dev.prumo.agenda.EventosDeExemplo.mestre;
import static org.assertj.core.api.Assertions.assertThat;

import dev.prumo.LinhasDoLog;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;

@ExtendWith(OutputCaptureExtension.class)
class LogsDaAgendaTests extends TesteDeEventos {

  @Test
  @DisplayName("Cada pedido da agenda tem um resultado, sem os dados do evento")
  void operacoes(CapturedOutput saida) {
    int inicio = saida.getAll().length();
    String id = ler(criar(pedido("titulo", "Titulo sigiloso")).body()).get("id").asString();
    consultar(SEMANA);
    editar(id, pedido("titulo", "Outro sigiloso"));
    excluir(id);

    String comId = " ms, id " + id + ")";
    assertThat(LinhasDoLog.resultados(saida, inicio))
        .containsExactly(
            "INFO Evento criado com sucesso (201, N" + comId,
            "INFO Eventos consultados com sucesso (200, N ms)",
            "INFO Evento editado com sucesso (200, N" + comId,
            "INFO Evento excluído com sucesso (204, N" + comId);
  }

  @Test
  @DisplayName("O id de uma ocorrência vai para o log sem a data que ele carrega")
  void ocorrencia(CapturedOutput saida) {
    calendario.mestres.add(mestre("serie", "RRULE:FREQ=DAILY"));
    calendario.eventos.add(EventosDeExemplo.ocorrencia("serie", "2027-01-04"));
    String id = consultar(SEMANA).getFirst().get("id").asString();
    assertThat(id).contains("_2027");
    int inicio = saida.getAll().length();

    excluir(id + "?alcance=SOMENTE_ESTE");

    assertThat(LinhasDoLog.resultados(saida, inicio))
        .containsExactly("INFO Evento excluído com sucesso (204, N ms, id serie)");
  }

  @Test
  @DisplayName("A falha do Google deixa o motivo dela e o resultado do pedido")
  void falhaDoGoogle(CapturedOutput saida) {
    calendario.metodoQueFalha = "POST";
    calendario.statusDaFalha = 500;
    int inicio = saida.getAll().length();

    assertThat(criar(pedido()).statusCode()).isEqualTo(503);

    assertThat(LinhasDoLog.resultados(saida, inicio))
        .containsExactly(
            "WARN Falha ao usar o Google Agenda (status: 500)",
            "ERROR Falha ao criar um evento: erro interno (503, N ms)");
  }
}
