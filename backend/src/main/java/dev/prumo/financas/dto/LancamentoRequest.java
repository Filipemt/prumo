package dev.prumo.financas.dto;

import dev.prumo.financas.model.DadosDoLancamento;
import dev.prumo.financas.model.TipoLancamento;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.LocalDate;
import tools.jackson.databind.annotation.JsonDeserialize;

public record LancamentoRequest(
    @NotNull(message = "Informe o tipo.") TipoLancamento tipo,
    // 12 inteiros e 2 casas: o que cabe em numeric(14,2).
    @NotNull(message = "Informe o valor.")
        @Positive(message = "O valor deve ser maior que zero.")
        @Digits(
            integer = 12,
            fraction = 2,
            message = "Use até 12 dígitos inteiros e 2 casas decimais.")
        // Com expoente enorme a contagem de dígitos estoura o int e passa; a comparação, não.
        @DecimalMax(
            value = "999999999999.99",
            message = "Use até 12 dígitos inteiros e 2 casas decimais.")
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
