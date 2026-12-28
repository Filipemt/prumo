package dev.prumo.treino.model;

import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * @param carga em kg, ou {@code null} quando o exercício foi marcado sem carga
 */
public record CargaDoTreino(long sessaoId, LocalDate dia, BigDecimal carga) {}
