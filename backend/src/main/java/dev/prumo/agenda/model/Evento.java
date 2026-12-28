package dev.prumo.agenda.model;

/** Um evento como está no Google agora. O Prumo não o grava. */
public record Evento(
    String id,
    String titulo,
    Horario horario,
    String cor,
    String local,
    String descricao,
    String linkMeet,
    Repeticao repeticao,
    boolean somenteLeitura) {}
