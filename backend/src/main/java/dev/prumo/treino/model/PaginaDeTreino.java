package dev.prumo.treino.model;

import java.util.List;
import java.util.function.ToLongFunction;

/**
 * Do mais recente para o mais antigo.
 *
 * @param proximo o treino a partir do qual continuar, ou {@code null} se não há mais
 */
public record PaginaDeTreino<T>(List<T> itens, Long proximo) {

  /**
   * @param lidos um item além do tamanho, quando houver, para saber se há próxima página
   * @param treino o identificador do treino de cada item
   */
  public static <T> PaginaDeTreino<T> de(List<T> lidos, int tamanho, ToLongFunction<T> treino) {
    if (lidos.size() <= tamanho) {
      return new PaginaDeTreino<>(lidos, null);
    }
    return new PaginaDeTreino<>(
        lidos.subList(0, tamanho), treino.applyAsLong(lidos.get(tamanho - 1)));
  }
}
