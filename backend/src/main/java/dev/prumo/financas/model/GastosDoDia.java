package dev.prumo.financas.model;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/** Os gastos de um dia. O total e a quantidade contam todos; a lista tem teto. */
public record GastosDoDia(
    LocalDate data, BigDecimal gasto, long quantidade, List<Lancamento> gastos) {}
