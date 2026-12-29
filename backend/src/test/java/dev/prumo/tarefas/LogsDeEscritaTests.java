package dev.prumo.tarefas;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;

@ExtendWith(OutputCaptureExtension.class)
class LogsDeEscritaTests extends TesteDeTarefas {

  private long usuario() {
    return jdbc.sql("select id from usuario").query(Long.class).single();
  }

  @Test
  @DisplayName("Criar, editar, concluir e remover registram rota, ids e usuário, sem o título")
  void escritas(CapturedOutput saida) {
    long id = diaria("Titulo sigiloso");
    editar(dona, id, "Outro sigiloso", null);
    marcar(dona, id, HOJE);
    remover(dona, id);

    String fim = " (usuário " + usuario() + ")";
    assertThat(saida)
        .contains(
            "Escrita POST /api/tarefas {} -> 201" + fim,
            "Escrita PUT /api/tarefas/{id} {id=" + id + "} -> 200" + fim,
            "Escrita PUT /api/tarefas/{id}/conclusoes/{dia} {id=" + id + "} -> 200" + fim,
            "Escrita DELETE /api/tarefas/{id} {id=" + id + "} -> 204" + fim)
        .doesNotContain("sigiloso", "dona@example.com");
  }

  @Test
  @DisplayName("Leitura, health e escrita recusada não entram no log")
  void semRuido(CapturedOutput saida) {
    dona.get(TAREFAS);
    dona.get("/api/health");
    assertThat(remover(dona, 999999).statusCode()).isEqualTo(404);
    assertThat(dona.post(TAREFAS, corpo("DIARIA", "", null)).statusCode()).isEqualTo(400);

    assertThat(saida).doesNotContain("Escrita ", " WARN ", " ERROR ");
  }
}
