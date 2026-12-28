package dev.prumo.financas.dto;

import dev.prumo.comum.DataIsoDeserializer;
import dev.prumo.financas.model.DadosDoLancamento;
import dev.prumo.financas.model.TipoLancamento;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;
import tools.jackson.databind.annotation.JsonDeserialize;

public record LancamentoRequest(
    @NotNull(message = "Informe o tipo.") TipoLancamento tipo,
    @ValorDeLancamento
        @Positive(message = "O valor deve ser maior que zero.")
        @JsonDeserialize(using = NumeroDeserializer.class)
        BigDecimal valor,
    Long categoriaId,
    // O PostgreSQL não guarda o caractere nulo em texto.
    @Size(max = 200, message = "Use até 200 caracteres.")
        @Pattern(regexp = "[^\\x00]*", message = "A descrição tem caracteres inválidos.")
        String descricao,
    @JsonDeserialize(using = DataIsoDeserializer.class) LocalDate data) {

  public DadosDoLancamento dados() {
    return new DadosDoLancamento(tipo, valor, categoriaId, descricao, data);
  }
}
