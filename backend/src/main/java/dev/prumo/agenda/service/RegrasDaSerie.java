package dev.prumo.agenda.service;

import dev.prumo.agenda.model.Horario;
import dev.prumo.agenda.model.Repeticao;
import dev.prumo.comum.Calendario;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.function.Function;
import java.util.function.UnaryOperator;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/** Escreve as linhas de repetição (RFC 5545) que vão para o Google. */
final class RegrasDaSerie {

  private static final String REGRA = "RRULE:";
  private static final String EXCLUIDAS = "EXDATE";

  private static final DateTimeFormatter DIA = DateTimeFormatter.BASIC_ISO_DATE;
  private static final DateTimeFormatter HORA = DateTimeFormatter.ofPattern("yyyyMMdd'T'HHmmss");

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

  /** A série passa a acabar antes da ocorrência em {@code lugar}. */
  static List<String> encerradaAntes(List<String> linhas, Horario lugar) {
    String ate =
        lugar instanceof Horario.DiaInteiro dias
            ? DIA.format(dias.primeiro().minusDays(1))
            : emUtc(lugar.comeco().toLocalDateTime().minusSeconds(1));
    return porRegra(
        linhas,
        partes -> {
          partes.removeIf(parte -> parte.startsWith("COUNT=") || parte.startsWith("UNTIL="));
          partes.add("UNTIL=" + ate);
          return partes;
        });
  }

  static boolean excluiDatas(String linha) {
    return linha.startsWith(EXCLUIDAS);
  }

  /** Acrescenta como datas excluídas os lugares das ocorrências que o dono tinha apagado. */
  static List<String> excluindo(List<String> linhas, List<Horario> lugares) {
    if (lugares.isEmpty()) {
      return linhas;
    }
    boolean dia = lugares.getFirst() instanceof Horario.DiaInteiro;
    String datas =
        lugares.stream()
            .map(lugar -> (dia ? DIA : HORA).format(lugar.comeco().toLocalDateTime()))
            .collect(Collectors.joining(","));
    return Stream.concat(linhas.stream(), Stream.of(cabecaDeExclusao(dia) + datas)).toList();
  }

  private static String cabecaDeExclusao(boolean dia) {
    return EXCLUIDAS + (dia ? ";VALUE=DATE:" : ";TZID=" + Calendario.FUSO.getId() + ":");
  }

  /**
   * O que sobra para a série que começa em {@code lugar}: as vezes ainda não usadas e as datas
   * excluídas dali em diante.
   */
  static List<String> aPartirDe(List<String> linhas, Horario lugar, long ocorrenciasAntes) {
    LocalDateTime corte = lugar.comeco().toLocalDateTime();
    long usadas =
        ocorrenciasAntes
            + linhas.stream()
                .filter(linha -> linha.startsWith(EXCLUIDAS))
                .flatMap(linha -> datas(linha, corte.toLocalTime()))
                .filter(data -> data.isBefore(corte))
                .count();
    List<String> comRestantes =
        porRegra(
            linhas,
            partes -> {
              partes.replaceAll(parte ->
                  parte.startsWith("COUNT=")
                      ? "COUNT=" + Math.max(1, Long.parseLong(parte.substring(6)) - usadas)
                      : parte);
              return partes;
            });
    return porExclusao(
        comRestantes, lugar, corte.toLocalTime(), data -> data.isBefore(corte) ? null : data);
  }

  /**
   * Acompanha a mudança do começo: o fim anda o mesmo tanto, e cada data excluída fica no período
   * dela. Numa frequência simples, o dia que a regra repetia sai, porque o novo começo já o diz. A
   * personalizada fica como está.
   */
  static List<String> movida(
      List<String> linhas,
      Horario antes,
      Horario depois,
      Repeticao repeticao,
      boolean trocouFrequencia) {
    boolean mesmoTipo = antes.getClass() == depois.getClass();
    if (mesmoTipo && antes.comeco().isEqual(depois.comeco())) {
      return linhas;
    }
    Duration salto =
        Duration.between(antes.comeco().toLocalDateTime(), depois.comeco().toLocalDateTime());
    LocalTime hora = antes.comeco().toLocalTime();
    List<String> regras =
        porRegra(
            linhas,
            partes -> {
              if (repeticao != Repeticao.PERSONALIZADA) {
                partes.removeIf(parte -> parte.startsWith("BY"));
              }
              partes.replaceAll(parte ->
                  parte.startsWith("UNTIL=")
                      ? "UNTIL="
                          + fim(data(parte.substring(6), ZoneOffset.UTC, hora).plus(salto), depois)
                      : parte);
              return partes;
            });
    // Regra que fixa os dias continua neles: a data excluída muda só de horário.
    boolean diasFixos =
        regras.stream().anyMatch(linha -> linha.startsWith(REGRA) && linha.contains("BY"));
    LocalDate primeiro = depois.comeco().toLocalDate();
    // Noutra frequência não há período que corresponda: a data fica.
    UnaryOperator<LocalDate> dia =
        trocouFrequencia
            ? excluida -> excluida
            : DiaDaExcluida.de(repeticao, antes.comeco().toLocalDate(), primeiro, diasFixos);
    LocalDateTime comecoAntigo = antes.comeco().toLocalDateTime();
    LocalTime novaHora = depois.comeco().toLocalTime();
    return porExclusao(
        regras,
        depois,
        hora,
        data -> {
          LocalDate nova = dia.apply(data.toLocalDate());
          // O que vinha depois do começo não pode cair nele: ali o dono não excluiu nada.
          boolean sobreOComeco = data.isAfter(comecoAntigo) && !nova.isAfter(primeiro);
          return sobreOComeco ? null : nova.atTime(novaHora);
        });
  }

  private static String fim(LocalDateTime local, Horario tipo) {
    return tipo instanceof Horario.DiaInteiro ? DIA.format(local) : emUtc(local);
  }

  private static String emUtc(LocalDateTime local) {
    return HORA.format(local.atZone(Calendario.FUSO).withZoneSameInstant(ZoneOffset.UTC)) + "Z";
  }

  private static List<String> porRegra(
      List<String> linhas, Function<List<String>, List<String>> mudanca) {
    return linhas.stream()
        .map(linha ->
            linha.startsWith(REGRA)
                ? REGRA
                    + String.join(
                        ";",
                        mudanca.apply(
                            new ArrayList<>(
                                Arrays.asList(linha.substring(REGRA.length()).split(";")))))
                : linha)
        .toList();
  }

  /**
   * Reescreve as linhas de datas excluídas, no formato que o tipo do evento pede. Data que vem sem
   * horário vale em {@code hora}; {@code nova} dá o lugar dela ou a descarta, com nulo.
   */
  private static List<String> porExclusao(
      List<String> linhas, Horario tipo, LocalTime hora, UnaryOperator<LocalDateTime> nova) {
    boolean dia = tipo instanceof Horario.DiaInteiro;
    return linhas.stream()
        .map(linha -> {
          if (!linha.startsWith(EXCLUIDAS)) {
            return Optional.of(linha);
          }
          String valores =
              datas(linha, hora)
                  .map(nova)
                  .filter(Objects::nonNull)
                  .map(data -> (dia ? DIA : HORA).format(data))
                  .collect(Collectors.joining(","));
          return Optional.of(valores).filter(v -> !v.isEmpty()).map(v -> cabecaDeExclusao(dia) + v);
        })
        .flatMap(Optional::stream)
        .toList();
  }

  /** As datas de uma linha EXDATE, no horário de São Paulo. */
  private static Stream<LocalDateTime> datas(String linha, LocalTime hora) {
    int doisPontos = linha.indexOf(':');
    ZoneId fuso =
        Arrays.stream(linha.substring(0, doisPontos).split(";"))
            .filter(parte -> parte.startsWith("TZID="))
            .map(parte -> ZoneId.of(parte.substring(5)))
            .findFirst()
            .orElse(Calendario.FUSO);
    return Arrays.stream(linha.substring(doisPontos + 1).split(","))
        .map(valor -> data(valor, fuso, hora));
  }

  /** Valor só com o dia vale no horário {@code hora}; com Z, é UTC; sem Z, é do fuso dado. */
  private static LocalDateTime data(String valor, ZoneId fuso, LocalTime hora) {
    if (valor.length() == 8) {
      return LocalDate.parse(valor, DIA).atTime(hora);
    }
    ZoneId origem = valor.endsWith("Z") ? ZoneOffset.UTC : fuso;
    return LocalDateTime.parse(valor.substring(0, 15), HORA)
        .atZone(origem)
        .withZoneSameInstant(Calendario.FUSO)
        .toLocalDateTime();
  }
}
