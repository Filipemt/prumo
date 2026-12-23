package dev.prumo.financas.model;

import java.math.BigDecimal;
import java.time.LocalDate;

/** O que quem usa informa ao criar ou editar. A data pode faltar até o serviço preenchê-la. */
public record DadosDoLancamento(
    TipoLancamento tipo, BigDecimal valor, Long categoriaId, String descricao, LocalDate data) {}
