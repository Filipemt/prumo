package dev.prumo.treino.model;

/** As cargas de um exercício ao longo dos treinos. */
public record Evolucao(Exercicio exercicio, PaginaDeTreino<CargaDoTreino> cargas) {}
