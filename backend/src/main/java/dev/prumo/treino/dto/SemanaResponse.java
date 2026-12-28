package dev.prumo.treino.dto;

import dev.prumo.treino.model.DiaDaSemana;
import dev.prumo.treino.model.FichaDoDia;
import java.util.Arrays;
import java.util.List;

/** Sempre os sete dias; {@code ficha} nula é descanso. */
public record SemanaResponse(List<Dia> dias) {

  public record Dia(DiaDaSemana dia, Escolhida ficha) {}

  public record Escolhida(long id, String nome) {}

  public static SemanaResponse de(List<FichaDoDia> planejada) {
    return new SemanaResponse(
        Arrays.stream(DiaDaSemana.values())
            .map(dia ->
                new Dia(
                    dia,
                    planejada.stream()
                        .filter(f -> f.dia() == dia)
                        .findFirst()
                        .map(f -> new Escolhida(f.fichaId(), f.nome()))
                        .orElse(null)))
            .toList());
  }
}
