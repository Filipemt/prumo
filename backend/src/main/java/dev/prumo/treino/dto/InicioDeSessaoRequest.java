package dev.prumo.treino.dto;

import jakarta.validation.constraints.NotNull;

public record InicioDeSessaoRequest(@NotNull(message = "Informe a ficha.") Long fichaId) {}
