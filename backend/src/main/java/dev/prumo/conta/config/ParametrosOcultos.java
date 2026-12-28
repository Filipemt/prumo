package dev.prumo.conta.config;

import java.util.ArrayList;
import java.util.List;
import org.springframework.util.MultiValueMap;

/**
 * Esconde os valores do formulário enviado ao Google quando ele é escrito como texto. Em DEBUG o
 * RestClient registra o corpo, que leva código e token de renovação. O envio não muda.
 */
final class ParametrosOcultos {

  private ParametrosOcultos() {}

  static void ocultar(MultiValueMap<String, String> parametros) {
    // Só o tipo do pedido fica legível; parâmetro novo nasce oculto.
    parametros.replaceAll(
        (nome, valores) -> "grant_type".equals(nome) ? valores : new Ocultos(valores));
  }

  private static final class Ocultos extends ArrayList<String> {

    private static final long serialVersionUID = 1L;

    private Ocultos(List<String> valores) {
      super(valores);
    }

    @Override
    public String toString() {
      return "[omitido]";
    }
  }
}
