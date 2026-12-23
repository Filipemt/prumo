package dev.prumo.financas.dto;

import jakarta.validation.constraints.Pattern;
import java.time.YearMonth;

/**
 * Sem {@code mes}, vale o atual. Chega como texto porque a conversão do Spring leria "" como
 * ausente.
 */
public record ResumoRequest(
    @Pattern(regexp = "\\d{4}-(0[1-9]|1[0-2])", message = "Valor inválido.") String mes) {

  public YearMonth mesPedido() {
    return mes == null ? null : YearMonth.parse(mes);
  }
}
