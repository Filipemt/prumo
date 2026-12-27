package dev.prumo.financas.model;

/**
 * O resultado de lançar.
 *
 * @param novo falso quando o pedido repetiu a chave de um lançamento já gravado
 */
public record Criacao(LancamentoComTotais resultado, boolean novo) {}
