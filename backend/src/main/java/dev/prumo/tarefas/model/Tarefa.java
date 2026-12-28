package dev.prumo.tarefas.model;

import java.time.LocalDate;

/**
 * Uma tarefa como aparece em um dia.
 *
 * @param prazo sempre {@code null} na diária
 * @param concluida se há conclusão no dia consultado
 */
public record Tarefa(long id, TipoTarefa tipo, String titulo, LocalDate prazo, boolean concluida) {}
