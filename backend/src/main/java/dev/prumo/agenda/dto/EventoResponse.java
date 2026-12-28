package dev.prumo.agenda.dto;

import dev.prumo.agenda.model.Evento;
import dev.prumo.agenda.model.Horario;
import dev.prumo.agenda.model.Repeticao;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;

/**
 * No dia inteiro, {@code inicio} e {@code fim} são datas e {@code fim} é o último dia; com horário,
 * são instantes com o fuso de São Paulo.
 */
public record EventoResponse(
    String id,
    String titulo,
    boolean diaInteiro,
    String inicio,
    String fim,
    String cor,
    String local,
    String descricao,
    String linkMeet,
    boolean repetido,
    Repeticao repeticao,
    boolean somenteLeitura) {

  public static EventoResponse de(Evento evento) {
    boolean diaInteiro = evento.horario() instanceof Horario.DiaInteiro;
    String inicio;
    String fim;
    switch (evento.horario()) {
      case Horario.DiaInteiro dias -> {
        inicio = dias.primeiro().toString();
        fim = dias.ultimo().toString();
      }
      case Horario.ComHora horas -> {
        inicio = texto(horas.comeco());
        fim = texto(horas.fim());
      }
    }
    return new EventoResponse(
        evento.id(),
        evento.titulo(),
        diaInteiro,
        inicio,
        fim,
        evento.cor(),
        evento.local(),
        evento.descricao(),
        evento.linkMeet(),
        evento.repeticao() != Repeticao.NAO_REPETE,
        evento.repeticao(),
        evento.somenteLeitura());
  }

  /** Em DEBUG o Spring escreve no log o corpo da resposta, e a agenda não vai para o log. */
  @Override
  public String toString() {
    return "EventoResponse[omitido]";
  }

  private static String texto(ZonedDateTime instante) {
    return DateTimeFormatter.ISO_OFFSET_DATE_TIME.format(instante);
  }
}
