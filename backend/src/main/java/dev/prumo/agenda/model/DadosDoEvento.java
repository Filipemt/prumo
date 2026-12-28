package dev.prumo.agenda.model;

/** O que o dono preenche. {@code repeticao} nula quer dizer: não mexer na que existe. */
public record DadosDoEvento(
    String titulo,
    Horario horario,
    String cor,
    String local,
    String descricao,
    Repeticao repeticao) {}
