package dev.prumo.treino.dto;

import java.math.BigDecimal;

/** {@code carga} nula quando o exercício ainda não tem. */
public record UltimaCargaResponse(BigDecimal carga) {}
