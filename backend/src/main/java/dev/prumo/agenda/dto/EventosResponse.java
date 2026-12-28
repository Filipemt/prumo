package dev.prumo.agenda.dto;

import dev.prumo.agenda.model.Evento;
import java.util.List;

public record EventosResponse(List<EventoResponse> eventos) {

  public static EventosResponse de(List<Evento> eventos) {
    return new EventosResponse(eventos.stream().map(EventoResponse::de).toList());
  }

  /** Como em {@link EventoResponse}: o que é da agenda não vai para o log. */
  @Override
  public String toString() {
    return "EventosResponse[" + eventos.size() + " eventos]";
  }
}
