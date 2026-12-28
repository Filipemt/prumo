package dev.prumo.tarefas.model;

/** Uma conclusão como aparece no histórico, com o título que a tarefa tinha no dia. */
public record TarefaConcluida(long id, TipoTarefa tipo, String titulo) {}
