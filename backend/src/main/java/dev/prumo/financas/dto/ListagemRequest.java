package dev.prumo.financas.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.time.YearMonth;

/** Parâmetros de consulta da listagem; página e tamanho têm padrão. */
public record ListagemRequest(
    @NotNull(message = "Informe o mês.") YearMonth mes,
    @Min(value = 0, message = "A página começa em 0.") Integer pagina,
    @Min(value = 1, message = "O tamanho vai de 1 a 100.")
        @Max(value = 100, message = "O tamanho vai de 1 a 100.")
        Integer tamanho) {

  public ListagemRequest {
    pagina = pagina == null ? 0 : pagina;
    tamanho = tamanho == null ? 20 : tamanho;
  }
}
