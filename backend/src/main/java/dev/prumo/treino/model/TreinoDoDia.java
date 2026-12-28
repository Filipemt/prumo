package dev.prumo.treino.model;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

/**
 * @param ficha a do plano para o dia, ou {@code null} no descanso
 * @param ultimasCargas por exercício; o que não tem carga não aparece
 * @param sessoes os treinos do dia, do mais recente para o mais antigo
 */
public record TreinoDoDia(
    LocalDate dia, Ficha ficha, Map<Long, BigDecimal> ultimasCargas, List<Sessao> sessoes) {}
