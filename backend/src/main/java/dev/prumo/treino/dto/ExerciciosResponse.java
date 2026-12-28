package dev.prumo.treino.dto;

import dev.prumo.treino.model.Exercicio;
import java.util.List;

public record ExerciciosResponse(List<Item> exercicios) {

  public record Item(long id, String nome) {}

  public static ExerciciosResponse de(List<Exercicio> exercicios) {
    return new ExerciciosResponse(
        exercicios.stream().map(e -> new Item(e.id(), e.nome())).toList());
  }
}
