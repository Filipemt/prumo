package dev.prumo.tarefas.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import java.time.LocalDate;
import org.springframework.format.annotation.DateTimeFormat;

/** Parâmetros de consulta do histórico; o tamanho é em dias. */
public record HistoricoRequest(
    @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate antes,
    @Min(value = 1, message = "O tamanho vai de 1 a 31.")
        @Max(value = 31, message = "O tamanho vai de 1 a 31.")
        Integer tamanho) {

  public HistoricoRequest {
    tamanho = tamanho == null ? 14 : tamanho;
  }
}
