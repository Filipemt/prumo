package dev.prumo.conta.dto;

import dev.prumo.conta.model.Areas;

public record AreasResponse(boolean financas, boolean treino, boolean tarefas, boolean agenda) {

  public static AreasResponse de(Areas areas) {
    return new AreasResponse(areas.financas(), areas.treino(), areas.tarefas(), areas.agenda());
  }
}
