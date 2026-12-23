package dev.prumo.financas.dto;

import dev.prumo.financas.model.Categoria;

public record CategoriaResponse(long id, String nome) {

  public static CategoriaResponse de(Categoria categoria) {
    return new CategoriaResponse(categoria.id(), categoria.nome());
  }
}
