package dev.prumo.treino.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;

/** Parâmetros de consulta do histórico; o tamanho é em treinos. */
public record PaginaDeTreinoRequest(
    Long antes,
    @Min(value = 1, message = "O tamanho vai de 1 a 50.")
        @Max(value = 50, message = "O tamanho vai de 1 a 50.")
        Integer tamanho) {

  public PaginaDeTreinoRequest {
    tamanho = tamanho == null ? 20 : tamanho;
  }
}
