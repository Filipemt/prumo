package dev.prumo.treino.model;

import java.util.List;

/**
 * @param descricao {@code null} quando não há
 * @param exercicios na ordem do treino
 */
public record Ficha(long id, String nome, String descricao, List<ExercicioDaFicha> exercicios) {}
