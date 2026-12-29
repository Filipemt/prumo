package dev.prumo.tarefas;

import static org.assertj.core.api.Assertions.assertThat;

import dev.prumo.LinhasDoLog;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;

@ExtendWith(OutputCaptureExtension.class)
class LogsDeOperacoesTests extends TesteDeTarefas {

  @Test
  @DisplayName("Cada pedido das tarefas tem um resultado, com o id e sem o título")
  void operacoes(CapturedOutput saida) {
    int inicio = saida.getAll().length();
    long id = diaria("Titulo sigiloso");
    dona.get(TAREFAS);
    editar(dona, id, "Outro sigiloso", null);
    marcar(dona, id, HOJE);
    escrever(dona, "DELETE", TAREFAS + "/" + id + "/conclusoes/" + HOJE, null);
    escrever(dona, "PUT", TAREFAS + "/ordem", "{\"tipo\":\"DIARIA\",\"ids\":[" + id + "]}");
    dona.get(TAREFAS + "/historico");
    remover(dona, id);

    String comId = " ms, id " + id + ")";
    assertThat(LinhasDoLog.resultados(saida, inicio))
        .containsExactly(
            "INFO Tarefa criada com sucesso (201, N" + comId,
            "INFO Tarefas do dia consultadas com sucesso (200, N ms)",
            "INFO Tarefa editada com sucesso (200, N" + comId,
            "INFO Tarefa concluída com sucesso (200, N" + comId,
            "INFO Conclusão da tarefa desfeita com sucesso (200, N" + comId,
            "INFO Tarefas reordenadas com sucesso (200, N ms)",
            "INFO Histórico de tarefas consultado com sucesso (200, N ms)",
            "INFO Tarefa removida com sucesso (204, N" + comId);
  }

  @Test
  @DisplayName("A recusa é um aviso com o motivo, sem id da URL nem o que foi enviado")
  void recusas(CapturedOutput saida) {
    int inicio = saida.getAll().length();
    remover(dona, 999999);
    dona.post(TAREFAS, corpo("DIARIA", "", null));

    assertThat(LinhasDoLog.resultados(saida, inicio))
        .containsExactly(
            "WARN Não foi possível remover a tarefa: não encontrado (404, N ms)",
            "WARN Não foi possível criar uma tarefa: dados inválidos (400, N ms)");
    assertThat(LinhasDoLog.desde(saida, inicio))
        .noneMatch(linha -> linha.mensagem().contains("999999"));
  }
}
