package dev.prumo.agenda.service;

import dev.prumo.agenda.model.Repeticao;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * Lê a regra de repetição do Google (RFC 5545). Só é uma das frequências simples a regra que diz
 * apenas "todo dia, semana, mês ou ano"; o resto é personalizada.
 */
final class RegraDeRepeticao {

  private static final Map<String, Repeticao> FREQUENCIAS =
      Map.of(
          "DAILY", Repeticao.DIARIA,
          "WEEKLY", Repeticao.SEMANAL,
          "MONTHLY", Repeticao.MENSAL,
          "YEARLY", Repeticao.ANUAL);

  /** Partes que não mudam a frequência: onde a semana começa e quando a série acaba. */
  private static final Set<String> NEUTRAS = Set.of("FREQ", "WKST", "UNTIL", "COUNT");

  private RegraDeRepeticao() {}

  static Repeticao de(List<String> linhas) {
    if (linhas == null) {
      return Repeticao.PERSONALIZADA;
    }
    // EXDATE só tira datas da série.
    List<String> regras = linhas.stream().filter(linha -> !linha.startsWith("EXDATE")).toList();
    if (regras.size() != 1 || !regras.getFirst().startsWith("RRULE:")) {
      return Repeticao.PERSONALIZADA;
    }
    Map<String, String> partes =
        Arrays.stream(regras.getFirst().substring("RRULE:".length()).split(";"))
            .map(parte -> parte.split("=", 2))
            .filter(parte -> parte.length == 2)
            .collect(Collectors.toMap(parte -> parte[0], parte -> parte[1], (um, outro) -> outro));
    Repeticao frequencia = FREQUENCIAS.get(partes.getOrDefault("FREQ", ""));
    boolean simples =
        frequencia != null
            && partes.entrySet().stream().allMatch(parte -> ehSimples(frequencia, parte));
    return simples ? frequencia : Repeticao.PERSONALIZADA;
  }

  /** O Google repete na regra o dia em que o evento já cai; um só dia continua sendo simples. */
  private static boolean ehSimples(Repeticao frequencia, Map.Entry<String, String> parte) {
    String valor = parte.getValue();
    return switch (parte.getKey()) {
      case "INTERVAL" -> valor.equals("1");
      case "BYDAY" -> frequencia == Repeticao.SEMANAL && valor.matches("[A-Z]{2}");
      case "BYMONTHDAY" ->
          (frequencia == Repeticao.MENSAL || frequencia == Repeticao.ANUAL)
              && valor.matches("\\d{1,2}");
      case "BYMONTH" -> frequencia == Repeticao.ANUAL && valor.matches("\\d{1,2}");
      default -> NEUTRAS.contains(parte.getKey());
    };
  }
}
