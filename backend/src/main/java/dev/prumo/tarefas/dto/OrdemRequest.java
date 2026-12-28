package dev.prumo.tarefas.dto;

import dev.prumo.tarefas.model.TipoTarefa;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;

/** A seção inteira de hoje, na ordem nova. */
public record OrdemRequest(
    @NotNull(message = "Informe o tipo.") TipoTarefa tipo,
    @NotNull(message = "Informe a ordem.") @Size(max = 500, message = "Valor inválido.")
        List<@NotNull(message = "Informe a ordem.") Long> ids) {}
