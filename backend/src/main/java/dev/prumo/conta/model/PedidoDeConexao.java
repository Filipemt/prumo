package dev.prumo.conta.model;

import java.io.Serial;
import java.io.Serializable;

/** O que fica na sessão enquanto o usuário está no Google: vale para um único retorno. */
public record PedidoDeConexao(String state, String codeVerifier) implements Serializable {

  @Serial private static final long serialVersionUID = 1L;

  @Override
  public String toString() {
    return "PedidoDeConexao[valores omitidos]";
  }
}
