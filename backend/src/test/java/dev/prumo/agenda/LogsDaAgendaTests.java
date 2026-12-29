package dev.prumo.agenda;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;

@ExtendWith(OutputCaptureExtension.class)
class LogsDaAgendaTests extends TesteDeEventos {

  @Test
  @DisplayName("Criar evento é registrado sem título nem id do Google")
  void criacao(CapturedOutput saida) {
    var resposta = criar(pedido("titulo", "Titulo sigiloso"));
    String id = ler(resposta.body()).get("id").asString();

    assertThat(saida)
        .contains("Escrita POST /api/agenda/eventos {} -> 201")
        .doesNotContain("sigiloso", id);
    assertThat(excluir(id).statusCode()).isEqualTo(204);
    assertThat(saida)
        .contains("Escrita DELETE /api/agenda/eventos/{id} {} -> 204")
        .doesNotContain(id);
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
    assertThat(saida).doesNotContain("Escrita ");
  }
}
