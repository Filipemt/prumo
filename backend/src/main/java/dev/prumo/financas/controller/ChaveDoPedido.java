package dev.prumo.financas.controller;

import dev.prumo.financas.service.CamposInvalidosException;
import java.util.Map;
import java.util.UUID;
import java.util.regex.Pattern;

/** A chave de um lançamento novo: um UUID no formato canônico. */
final class ChaveDoPedido {

  static final String CABECALHO = "Idempotency-Key";

  // `UUID.fromString` também aceita grupos curtos, como "1-1-1-1-1".
  private static final Pattern FORMATO =
      Pattern.compile("\\p{XDigit}{8}(-\\p{XDigit}{4}){3}-\\p{XDigit}{12}");

  private ChaveDoPedido() {}

  /** {@code null} quando o pedido não traz o cabeçalho. */
  static UUID ler(String valor) {
    if (valor == null) {
      return null;
    }
    if (!FORMATO.matcher(valor).matches()) {
      throw new CamposInvalidosException(Map.of(CABECALHO, "Valor inválido."));
    }
    return UUID.fromString(valor);
  }
}
