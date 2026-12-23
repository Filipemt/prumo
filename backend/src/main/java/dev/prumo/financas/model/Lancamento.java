package dev.prumo.financas.model;

import java.math.BigDecimal;
import java.time.LocalDate;

/** Como gravado no banco. A categoria só existe em gasto. */
public record Lancamento(
    long id,
    TipoLancamento tipo,
    BigDecimal valor,
    Categoria categoria,
    String descricao,
    LocalDate data) {}
