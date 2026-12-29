package dev.prumo.comum;

import java.sql.SQLException;
import java.util.Collections;
import java.util.IdentityHashMap;
import java.util.Set;

/**
 * Cópia de uma falha para o log: tipos, causas e pilha, sem as mensagens. A mensagem de uma falha
 * inesperada pode trazer SQL, valores gravados ou o que o cliente enviou.
 */
final class SemMensagem extends Exception {

  private static final long serialVersionUID = 1L;

  private SemMensagem(Throwable falha, Set<Throwable> copiadas) {
    super(descrever(falha));
    setStackTrace(falha.getStackTrace());
    Throwable causa = falha.getCause();
    if (causa != null && copiadas.add(causa)) {
      initCause(new SemMensagem(causa, copiadas));
    }
  }

  static Throwable de(Throwable falha) {
    Set<Throwable> copiadas = Collections.newSetFromMap(new IdentityHashMap<>());
    copiadas.add(falha);
    return new SemMensagem(falha, copiadas);
  }

  /** O SQLState é um código fixo do banco, sem dado algum, e diz o tipo da falha. */
  private static String descrever(Throwable falha) {
    String tipo = falha.getClass().getName();
    return falha instanceof SQLException sql
        ? tipo + " (SQLState " + sql.getSQLState() + ")"
        : tipo;
  }

  @Override
  public String toString() {
    return getMessage();
  }
}
