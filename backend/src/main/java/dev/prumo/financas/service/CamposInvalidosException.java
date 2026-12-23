package dev.prumo.financas.service;

import java.util.Map;

/** Regra de negócio violada em um ou mais campos do pedido. */
public class CamposInvalidosException extends RuntimeException {

  private final transient Map<String, String> erros;

  public CamposInvalidosException(Map<String, String> erros) {
    super("Campos inválidos: " + erros.keySet());
    this.erros = Map.copyOf(erros);
  }

  public Map<String, String> erros() {
    return erros;
  }
}
