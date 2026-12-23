package dev.prumo.financas.model;

/**
 * O lançamento gravado e os totais já com ele. O lançamento é {@code null} quando um ajuste não
 * tinha diferença a gravar.
 */
public record LancamentoComTotais(Lancamento lancamento, Totais totais) {}
