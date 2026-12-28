package dev.prumo.treino.dto;

import dev.prumo.treino.model.CargaDoTreino;
import dev.prumo.treino.model.Evolucao;
import java.util.List;

public record EvolucaoResponse(
    long exercicioId, String nome, List<CargaDoTreino> cargas, Long proximo) {

  public static EvolucaoResponse de(Evolucao evolucao) {
    return new EvolucaoResponse(
        evolucao.exercicio().id(),
        evolucao.exercicio().nome(),
        evolucao.cargas().itens(),
        evolucao.cargas().proximo());
  }
}
