package dev.prumo.treino.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;

/** Substitui a marcação e a carga; carga ausente ou nula apaga. */
public record MarcacaoRequest(
    @NotNull(message = "Informe se foi feito.") Boolean feito,
    @DecimalMin(value = "0", message = "Use 0 ou mais.")
        @Digits(integer = 4, fraction = 2, message = "Use até 9999.99, com 2 casas.")
        BigDecimal carga) {}
