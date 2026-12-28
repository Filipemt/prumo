package dev.prumo.treino.model;

/** Um exercício como chega para ser gravado em uma ficha. */
public record ExercicioInformado(
    String nome, int series, int repeticoes, int descansoSegundos, boolean pesoDoCorpo) {}
