package dev.prumo.treino.dto;

import dev.prumo.treino.model.ExercicioInformado;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;

/** Os textos são conferidos no serviço, depois de tirados os espaços das pontas. */
public record FichaRequest(
    String nome,
    String descricao,
    @NotNull(message = "Informe os exercícios.")
        @Size(max = 100, message = "Use até 100 exercícios.")
        List<@NotNull(message = "Informe o exercício.") @Valid Item> exercicios) {

  public record Item(
      String nome,
      @NotNull(message = "Informe as séries.") @Min(value = 1, message = "Use 1 ou mais.")
          Integer series,
      @NotNull(message = "Informe as repetições.") @Min(value = 1, message = "Use 1 ou mais.")
          Integer repeticoes,
      @NotNull(message = "Informe o descanso.") @Min(value = 0, message = "Use 0 ou mais.")
          Integer descansoSegundos,
      @NotNull(message = "Informe se é peso do corpo.") Boolean pesoDoCorpo) {}

  /** Só vale depois da validação. */
  public List<ExercicioInformado> informados() {
    return exercicios.stream()
        .map(e ->
            new ExercicioInformado(
                e.nome(), e.series(), e.repeticoes(), e.descansoSegundos(), e.pesoDoCorpo()))
        .toList();
  }
}
