package dev.prumo.tarefas.dto;

import dev.prumo.comum.DataIsoDeserializer;
import dev.prumo.tarefas.model.TipoTarefa;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;
import tools.jackson.databind.annotation.JsonDeserialize;

/** Título e prazo dependem do tipo e do dia, e por isso são conferidos no serviço. */
public record NovaTarefaRequest(
    @NotNull(message = "Informe o tipo.") TipoTarefa tipo,
    String titulo,
    @JsonDeserialize(using = DataIsoDeserializer.class) LocalDate prazo) {}
