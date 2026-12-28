package dev.prumo.tarefas.model;

import java.time.LocalDate;
import java.util.List;

/** As duas seções de um dia, cada uma na ordem de exibição. */
public record TarefasDoDia(LocalDate dia, List<Tarefa> diarias, List<Tarefa> avulsas) {}
