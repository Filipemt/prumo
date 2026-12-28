package dev.prumo.agenda.dto;

import dev.prumo.comum.CamposInvalidosException;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.Map;

/**
 * As datas chegam como texto porque a conversão do Spring leria "" como ausente e aceitaria outros
 * formatos.
 */
public record ConsultaDeEventosRequest(
    @NotNull(message = "Informe a data.") @Pattern(regexp = FORMATO, message = INVALIDO)
        String inicio,
    @NotNull(message = "Informe a data.") @Pattern(regexp = FORMATO, message = INVALIDO)
        String fim) {

  private static final String FORMATO = "\\d{4}-\\d{2}-\\d{2}";
  private static final String INVALIDO = "Valor inválido.";

  public LocalDate primeiroDia() {
    return data("inicio", inicio);
  }

  public LocalDate ultimoDia() {
    return data("fim", fim);
  }

  private static LocalDate data(String campo, String valor) {
    try {
      return LocalDate.parse(valor);
    } catch (DateTimeParseException diaQueNaoExiste) {
      throw new CamposInvalidosException(Map.of(campo, INVALIDO));
    }
  }
}
