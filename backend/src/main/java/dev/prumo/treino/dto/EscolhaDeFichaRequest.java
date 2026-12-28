package dev.prumo.treino.dto;

import jakarta.validation.constraints.NotNull;

/** O descanso não vem por aqui: é a remoção da escolha do dia. */
public record EscolhaDeFichaRequest(@NotNull(message = "Informe a ficha.") Long fichaId) {}
