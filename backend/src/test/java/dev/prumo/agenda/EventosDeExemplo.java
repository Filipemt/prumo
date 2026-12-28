package dev.prumo.agenda;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** Eventos fictícios no formato que o Google Agenda devolve. */
final class EventosDeExemplo {

  private EventosDeExemplo() {}

  static Map<String, Object> comHorario(String id, String inicio, String fim) {
    return evento(id, Map.of("dateTime", inicio), Map.of("dateTime", fim));
  }

  /** Como no Google, {@code fimExclusivo} é o dia seguinte ao último. */
  static Map<String, Object> diaInteiro(String id, String inicio, String fimExclusivo) {
    return evento(id, Map.of("date", inicio), Map.of("date", fimExclusivo));
  }

  static Map<String, Object> mestre(String id, String... regras) {
    Map<String, Object> mestre =
        comHorario(id, "2026-01-05T09:00:00-03:00", "2026-01-05T10:00:00-03:00");
    mestre.put("recurrence", List.of(regras));
    return mestre;
  }

  static Map<String, Object> ocorrencia(String serie, String dia) {
    Map<String, Object> ocorrencia =
        comHorario(serie + "_" + dia, dia + "T09:00:00-03:00", dia + "T10:00:00-03:00");
    ocorrencia.put("recurringEventId", serie);
    ocorrencia.put("originalStartTime", Map.of("dateTime", dia + "T09:00:00-03:00"));
    return ocorrencia;
  }

  static Map<String, Object> com(Map<String, Object> evento, String campo, Object valor) {
    evento.put(campo, valor);
    return evento;
  }

  private static Map<String, Object> evento(
      String id, Map<String, String> inicio, Map<String, String> fim) {
    Map<String, Object> evento = new LinkedHashMap<>();
    evento.put("id", id);
    evento.put("status", "confirmed");
    evento.put("summary", "Evento " + id);
    evento.put("organizer", Map.of("email", "dona@example.com", "self", true));
    evento.put("start", inicio);
    evento.put("end", fim);
    return evento;
  }
}
