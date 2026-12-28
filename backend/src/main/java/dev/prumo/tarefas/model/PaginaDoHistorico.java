package dev.prumo.tarefas.model;

import java.time.LocalDate;
import java.util.List;

/**
 * Dias do mais recente para o mais antigo.
 *
 * @param proximo o corte da página seguinte, ou {@code null} se não há mais dias
 */
public record PaginaDoHistorico(List<DiaDoHistorico> dias, LocalDate proximo) {}
