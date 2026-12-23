package dev.prumo.financas.model;

import java.math.BigDecimal;
import java.time.LocalDate;

/** Soma dos lançamentos de um tipo em um dia. */
public record SomaDoDia(LocalDate data, TipoLancamento tipo, BigDecimal total) {}
