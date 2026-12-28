package dev.prumo.agenda.service;

import dev.prumo.agenda.model.Horario;
import dev.prumo.comum.Calendario;
import java.time.Duration;
import java.time.LocalDate;
import java.time.ZonedDateTime;
import java.time.temporal.ChronoUnit;

/** Contas de horário entre uma ocorrência e a sua série. */
final class HorariosDaSerie {

  private HorariosDaSerie() {}

  static Horario de(EventoDoGoogle evento) {
    return TraducaoDeEventos.horario(evento.start(), evento.end());
  }

  static Horario lugar(EventoDoGoogle serie, EventoDoGoogle ocorrencia) {
    return lugar(de(serie), ocorrencia.originalStartTime());
  }

  /** O lugar que a ocorrência ocupa na série, mesmo que ela tenha sido movida. */
  static Horario lugar(Horario serie, EventoDoGoogle.Ponta original) {
    return switch (serie) {
      case Horario.DiaInteiro dias ->
          diaInteiro(LocalDate.parse(original.date()), duracaoEmDias(dias));
      case Horario.ComHora horas -> {
        ZonedDateTime comeco = TraducaoDeEventos.emSaoPaulo(original.dateTime());
        yield new Horario.ComHora(comeco, comeco.plus(duracao(horas)));
      }
    };
  }

  /**
   * A série depois de a ocorrência {@code antes} virar {@code depois}: anda os mesmos dias e fica
   * com o novo horário e a nova duração. Assim as ocorrências anteriores não se perdem.
   */
  static Horario deslocada(Horario serie, Horario antes, Horario depois) {
    long dias =
        ChronoUnit.DAYS.between(antes.comeco().toLocalDate(), depois.comeco().toLocalDate());
    LocalDate primeiro = serie.comeco().toLocalDate().plusDays(dias);
    return switch (depois) {
      case Horario.DiaInteiro novo -> diaInteiro(primeiro, duracaoEmDias(novo));
      case Horario.ComHora novo -> {
        ZonedDateTime comeco = primeiro.atTime(novo.comeco().toLocalTime()).atZone(Calendario.FUSO);
        yield new Horario.ComHora(comeco, comeco.plus(duracao(novo)));
      }
    };
  }

  private static Horario diaInteiro(LocalDate primeiro, long diasAMais) {
    return new Horario.DiaInteiro(
        primeiro, primeiro.plusDays(diasAMais), primeiro.atStartOfDay(Calendario.FUSO));
  }

  private static long duracaoEmDias(Horario.DiaInteiro dias) {
    return ChronoUnit.DAYS.between(dias.primeiro(), dias.ultimo());
  }

  private static Duration duracao(Horario.ComHora horas) {
    return Duration.between(horas.comeco(), horas.fim());
  }
}
