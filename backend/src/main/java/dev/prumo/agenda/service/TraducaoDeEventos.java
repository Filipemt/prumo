package dev.prumo.agenda.service;

import dev.prumo.agenda.model.Evento;
import dev.prumo.agenda.model.Horario;
import dev.prumo.agenda.model.Repeticao;
import dev.prumo.comum.Calendario;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZonedDateTime;

/** Do formato do Google para o do Prumo, com os horários em São Paulo. */
final class TraducaoDeEventos {

  private TraducaoDeEventos() {}

  static Evento traduzir(EventoDoGoogle origem, Repeticao repeticao) {
    return new Evento(
        origem.id(),
        origem.summary() == null ? "" : origem.summary(),
        horario(origem.start(), origem.end()),
        origem.colorId(),
        origem.location(),
        origem.description(),
        origem.hangoutLink(),
        repeticao,
        deOutraPessoa(origem));
  }

  static boolean deOutraPessoa(EventoDoGoogle evento) {
    return evento.organizer() != null && !Boolean.TRUE.equals(evento.organizer().self());
  }

  static Horario horario(EventoDoGoogle.Ponta inicio, EventoDoGoogle.Ponta fim) {
    if (inicio.date() == null) {
      return new Horario.ComHora(emSaoPaulo(inicio.dateTime()), emSaoPaulo(fim.dateTime()));
    }
    LocalDate primeiro = LocalDate.parse(inicio.date());
    // O Google manda o dia seguinte ao último.
    LocalDate ultimo = LocalDate.parse(fim.date()).minusDays(1);
    return new Horario.DiaInteiro(primeiro, ultimo, primeiro.atStartOfDay(Calendario.FUSO));
  }

  static ZonedDateTime emSaoPaulo(String instante) {
    return OffsetDateTime.parse(instante).atZoneSameInstant(Calendario.FUSO);
  }
}
