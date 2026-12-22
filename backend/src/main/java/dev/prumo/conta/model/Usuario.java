package dev.prumo.conta.model;

import java.util.Locale;

/** Quem usa o Prumo, como gravado no banco. */
public record Usuario(long id, String nome, String email) {

  /** O e-mail identifica a pessoa sem diferenciar maiúsculas nem espaços nas pontas. */
  public static String normalizarEmail(String email) {
    return email.strip().toLowerCase(Locale.ROOT);
  }
}
