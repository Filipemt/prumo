package dev.prumo.conta.dto;

import com.fasterxml.jackson.annotation.JsonAnySetter;
import dev.prumo.comum.BooleanoEstritoDeserializer;
import dev.prumo.conta.model.Areas;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.Map;
import tools.jackson.databind.annotation.JsonDeserialize;

/**
 * As quatro áreas, todas obrigatórias. O Jackson do Spring ignora campo desconhecido; aqui ele é
 * recusado, para que um erro de digitação não pareça gravado.
 */
public record AreasRequest(
    @NotNull(message = "Informe se Finanças fica ligada.")
        @JsonDeserialize(using = BooleanoEstritoDeserializer.class)
        Boolean financas,
    @NotNull(message = "Informe se Treino fica ligado.")
        @JsonDeserialize(using = BooleanoEstritoDeserializer.class)
        Boolean treino,
    @NotNull(message = "Informe se Tarefas fica ligada.")
        @JsonDeserialize(using = BooleanoEstritoDeserializer.class)
        Boolean tarefas,
    @NotNull(message = "Informe se Agenda fica ligada.")
        @JsonDeserialize(using = BooleanoEstritoDeserializer.class)
        Boolean agenda,
    @JsonAnySetter @Size(max = 0, message = "Há campos que não existem.")
        Map<String, Object> desconhecidos) {

  public Areas paraAreas() {
    return new Areas(financas, treino, tarefas, agenda);
  }
}
