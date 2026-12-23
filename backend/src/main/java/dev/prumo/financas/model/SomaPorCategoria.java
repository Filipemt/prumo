package dev.prumo.financas.model;

import java.math.BigDecimal;

/** Soma dos gastos de uma categoria em um mês. */
public record SomaPorCategoria(Categoria categoria, BigDecimal total) {}
