package dev.prumo.tarefas.dto;

import dev.prumo.tarefas.model.TarefasDoDia;
import java.time.LocalDate;
import java.util.List;

public record TarefasDoDiaResponse(
    LocalDate dia, List<TarefaResponse> diarias, List<TarefaResponse> avulsas) {

  public static TarefasDoDiaResponse de(TarefasDoDia tarefas) {
    return new TarefasDoDiaResponse(
        tarefas.dia(),
        tarefas.diarias().stream().map(TarefaResponse::de).toList(),
        tarefas.avulsas().stream().map(TarefaResponse::de).toList());
  }
}
