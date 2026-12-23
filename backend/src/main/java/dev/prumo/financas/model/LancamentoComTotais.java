package dev.prumo.financas.model;

/** O lançamento gravado e os totais já com ele. */
public record LancamentoComTotais(Lancamento lancamento, Totais totais) {}
