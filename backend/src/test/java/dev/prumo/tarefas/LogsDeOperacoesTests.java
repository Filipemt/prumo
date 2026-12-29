package dev.prumo.tarefas;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;

@ExtendWith(OutputCaptureExtension.class)
class LogsDeOperacoesTests extends TesteDeTarefas {

  private long usuario() {
    return jdbc.sql("select id from usuario").query(Long.class).single();
  }

  @Test
  @DisplayName("Cada consulta e escrita das tarefas é registrada uma vez, sem o título")
  void operacoes(CapturedOutput saida) {
    long u = usuario();
    long id = diaria("Titulo sigiloso");
    dona.get(TAREFAS);
    editar(dona, id, "Outro sigiloso", null);
    marcar(dona, id, HOJE);
    escrever(dona, "DELETE", TAREFAS + "/" + id + "/conclusoes/" + HOJE, null);
    escrever(dona, "PUT", TAREFAS + "/ordem", "{\"tipo\":\"DIARIA\",\"ids\":[" + id + "]}");
    dona.get(TAREFAS + "/historico");
    remover(dona, id);

    String registro = "(usuário " + u + ", id " + id + ")";
    assertThat(saida)
        .containsOnlyOnce("Tarefa criada " + registro)
        .containsOnlyOnce("Consulta das tarefas do dia (usuário " + u + ", itens 1)")
        .containsOnlyOnce("Tarefa editada " + registro)
        .containsOnlyOnce("Tarefa concluída " + registro)
        .containsOnlyOnce("Conclusão de tarefa desfeita " + registro)
        .containsOnlyOnce("Tarefas reordenadas (usuário " + u + ", itens 1)")
        .containsOnlyOnce("Consulta do histórico de tarefas (usuário " + u + ", dias 0)")
        .containsOnlyOnce("Tarefa removida " + registro)
        .doesNotContain("sigiloso", "dona@example.com");
  }

  @Test
  @DisplayName("Health e escrita recusada não entram no log")
  void semRuido(CapturedOutput saida) {
    dona.get("/api/health");
    assertThat(remover(dona, 999999).statusCode()).isEqualTo(404);
    assertThat(dona.post(TAREFAS, corpo("DIARIA", "", null)).statusCode()).isEqualTo(400);

    assertThat(saida).doesNotContain("Tarefa ", "Consulta ", " WARN ", " ERROR ");
  }
}
