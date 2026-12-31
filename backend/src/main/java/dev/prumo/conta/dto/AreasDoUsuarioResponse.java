package dev.prumo.conta.dto;

import dev.prumo.conta.model.AreasDoUsuario;

public record AreasDoUsuarioResponse(AreasResponse areas, boolean areasEscolhidas) {

  public static AreasDoUsuarioResponse de(AreasDoUsuario dados) {
    return new AreasDoUsuarioResponse(AreasResponse.de(dados.areas()), dados.escolhidas());
  }
}
