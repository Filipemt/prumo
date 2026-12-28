package dev.prumo.treino.model;

/**
 * @param exercicioId o mesmo em todas as fichas que têm o exercício
 */
public record ExercicioDaFicha(
    long exercicioId,
    String nome,
    int series,
    int repeticoes,
    int descansoSegundos,
    boolean pesoDoCorpo) {}
