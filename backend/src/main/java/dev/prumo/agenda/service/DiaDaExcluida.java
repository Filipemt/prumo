package dev.prumo.agenda.service;

import dev.prumo.agenda.model.Repeticao;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.function.UnaryOperator;

/**
 * Onde cai, na série que mudou de data, o dia que o dono tinha excluído: no mesmo dia, semana, mês
 * ou ano de antes. Andar os mesmos dias traria de volta, numa série diária, justamente ele.
 */
final class DiaDaExcluida {

  private DiaDaExcluida() {}

  /** {@code antes} e {@code depois} são o primeiro dia da série antes e depois da mudança. */
  static UnaryOperator<LocalDate> de(
      Repeticao repeticao, LocalDate antes, LocalDate depois, boolean diasFixos) {
    if (antes.equals(depois)) {
      return excluido -> excluido;
    }
    return switch (repeticao) {
      case NAO_REPETE, DIARIA -> excluido -> excluido;
      // Mesma semana, que no Prumo vai de domingo a sábado.
      case SEMANAL -> excluido -> excluido.plusDays(naSemana(depois) - naSemana(antes));
      case MENSAL ->
          excluido ->
              antes.getDayOfMonth() == depois.getDayOfMonth()
                  ? excluido
                  : noDia(excluido, depois.getDayOfMonth());
      case ANUAL ->
          excluido ->
              antes.getMonthValue() == depois.getMonthValue()
                      && antes.getDayOfMonth() == depois.getDayOfMonth()
                  ? excluido
                  : noDia(
                      excluido.withDayOfMonth(1).withMonth(depois.getMonthValue()),
                      depois.getDayOfMonth());
      // Sem saber a frequência: ou a regra fixa os dias, ou eles andam com o começo.
      case PERSONALIZADA ->
          excluido ->
              diasFixos ? excluido : excluido.plusDays(ChronoUnit.DAYS.between(antes, depois));
    };
  }

  private static int naSemana(LocalDate dia) {
    return dia.getDayOfWeek().getValue() % 7;
  }

  private static LocalDate noDia(LocalDate mes, int dia) {
    return mes.withDayOfMonth(Math.min(dia, mes.lengthOfMonth()));
  }
}
