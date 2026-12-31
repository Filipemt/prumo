package dev.prumo.conta.model;

/** As áreas opcionais do Prumo. Hoje é fixa e por isso não aparece aqui. */
public record Areas(boolean financas, boolean treino, boolean tarefas, boolean agenda) {

  /** O que uma conta sem escolha vê: tudo ligado. */
  public static Areas todas() {
    return new Areas(true, true, true, true);
  }
}
