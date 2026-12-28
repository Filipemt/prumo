package dev.prumo.agenda.service;

import dev.prumo.agenda.model.Horario;
import dev.prumo.comum.Calendario;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalTime;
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
   * Onde a série passa a começar quando a escolhida, que ocupa {@code lugar} e está em {@code
   * atual}, é salva em {@code enviado}. Só vale para as seguintes o que o dono mudou em relação ao
   * que via: o dia, a hora e a duração que ficaram iguais seguem os da série. Assim, a ocorrência
   * movida não arrasta as outras.
   */
  static Horario comMudancas(Horario lugar, Horario atual, Horario enviado) {
    LocalDate visto = atual.comeco().toLocalDate();
    LocalDate dia = enviado.comeco().toLocalDate();
    if (dia.equals(visto)) {
      dia = lugar.comeco().toLocalDate();
    }
    // Trocar entre dia inteiro e horário é uma mudança: vale o que foi enviado.
    if (enviado.getClass() != atual.getClass()) {
      return noDia(enviado, dia);
    }
    return switch (enviado) {
      case Horario.ComHora novo
          when lugar instanceof Horario.ComHora serie && atual instanceof Horario.ComHora era -> {
        LocalTime hora =
            (novo.comeco().toLocalTime().equals(era.comeco().toLocalTime()) ? serie : novo)
                .comeco()
                .toLocalTime();
        ZonedDateTime comeco = dia.atTime(hora).atZone(Calendario.FUSO);
        Duration duracao = duracao(duracao(novo).equals(duracao(era)) ? serie : novo);
        yield new Horario.ComHora(comeco, comeco.plus(duracao));
      }
      case Horario.DiaInteiro novo
          when atual instanceof Horario.DiaInteiro era
              && duracaoEmDias(novo) != duracaoEmDias(era) ->
          noDia(novo, dia);
      // Sem mudança na duração, ou com a escolhida de outro tipo que a série: a forma é a dela.
      default -> noDia(lugar, dia);
    };
  }

  private static Horario noDia(Horario forma, LocalDate dia) {
    return switch (forma) {
      case Horario.DiaInteiro dias -> diaInteiro(dia, duracaoEmDias(dias));
      case Horario.ComHora horas -> {
        ZonedDateTime comeco = dia.atTime(horas.comeco().toLocalTime()).atZone(Calendario.FUSO);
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
