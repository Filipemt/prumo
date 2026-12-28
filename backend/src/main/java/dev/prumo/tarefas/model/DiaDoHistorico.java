package dev.prumo.tarefas.model;

import java.time.LocalDate;
import java.util.List;

/** O que foi concluído em um dia, na ordem em que foi marcado. */
public record DiaDoHistorico(LocalDate dia, List<TarefaConcluida> tarefas) {}
