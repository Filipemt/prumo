package dev.prumo.financas.model;

import java.math.BigDecimal;

/** Soma dos lançamentos de um tipo: a de sempre e a do mês consultado. */
public record SomaPorTipo(TipoLancamento tipo, BigDecimal total, BigDecimal noMes) {}
