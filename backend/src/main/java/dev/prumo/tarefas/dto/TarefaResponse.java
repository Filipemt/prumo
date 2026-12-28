package dev.prumo.tarefas.dto;

import dev.prumo.tarefas.model.Tarefa;
import dev.prumo.tarefas.model.TipoTarefa;
import java.time.LocalDate;

public record TarefaResponse(
    long id, TipoTarefa tipo, String titulo, LocalDate prazo, boolean concluida) {

  public static TarefaResponse de(Tarefa tarefa) {
    return new TarefaResponse(
        tarefa.id(), tarefa.tipo(), tarefa.titulo(), tarefa.prazo(), tarefa.concluida());
  }
}
