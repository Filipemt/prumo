package dev.prumo.treino.dto;

import dev.prumo.treino.model.Ficha;
import java.util.List;

public record FichasResponse(List<FichaResponse> fichas) {

  public static FichasResponse de(List<Ficha> fichas) {
    return new FichasResponse(fichas.stream().map(FichaResponse::de).toList());
  }
}
