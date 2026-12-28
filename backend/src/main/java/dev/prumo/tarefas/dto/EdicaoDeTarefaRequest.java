package dev.prumo.tarefas.dto;

import dev.prumo.comum.DataIsoDeserializer;
import java.time.LocalDate;
import tools.jackson.databind.annotation.JsonDeserialize;

/** Substitui título e prazo: sem prazo no pedido, a tarefa fica sem ele. */
public record EdicaoDeTarefaRequest(
    String titulo, @JsonDeserialize(using = DataIsoDeserializer.class) LocalDate prazo) {}
