package dev.prumo.comum;

import jakarta.servlet.http.HttpServletRequest;
import org.slf4j.MDC;

public final class Requisicao {

  static final String CODIGO = "requisicao";
  static final String REGISTRO = "registro";
  static final String RECUSA = "prumo.recusa";

  private Requisicao() {}

  public static void registro(Object id) {
    MDC.put(REGISTRO, String.valueOf(id));
  }

  public static void recusada(HttpServletRequest pedido, Motivo motivo) {
    pedido.setAttribute(RECUSA, motivo);
  }
}
