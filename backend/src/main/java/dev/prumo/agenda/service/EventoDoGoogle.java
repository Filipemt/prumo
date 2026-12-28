package dev.prumo.agenda.service;

import java.util.List;

/** Os campos do recurso {@code Event} da API do Google que o Prumo lê. */
record EventoDoGoogle(
    String id,
    String status,
    String summary,
    String colorId,
    String location,
    String description,
    String hangoutLink,
    String recurringEventId,
    Ponta originalStartTime,
    List<String> recurrence,
    Organizador organizer,
    Ponta start,
    Ponta end) {

  /** O Google omite {@code self} quando é falso. */
  record Organizador(Boolean self) {}

  /** Só um dos dois vem: {@code date} no dia inteiro, {@code dateTime} com horário. */
  record Ponta(String date, String dateTime) {}
}
