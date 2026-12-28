package dev.prumo.agenda.service;

import dev.prumo.agenda.model.Repeticao;
import java.util.List;
import java.util.Map;

/** Escreve as linhas de repetição (RFC 5545) que vão para o Google. */
final class RegrasDaSerie {

  private static final String REGRA = "RRULE:";
  private static final Map<Repeticao, String> FREQUENCIAS =
      Map.of(
          Repeticao.DIARIA, "DAILY",
          Repeticao.SEMANAL, "WEEKLY",
          Repeticao.MENSAL, "MONTHLY",
          Repeticao.ANUAL, "YEARLY");

  private RegrasDaSerie() {}

  /** Lista vazia quando não repete. */
  static List<String> nova(Repeticao repeticao) {
    String frequencia = FREQUENCIAS.get(repeticao);
    return frequencia == null ? List.of() : List.of(REGRA + "FREQ=" + frequencia);
  }
}
