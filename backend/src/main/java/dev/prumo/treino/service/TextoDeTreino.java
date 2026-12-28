package dev.prumo.treino.service;

import java.text.Normalizer;
import java.util.Locale;
import java.util.Map;

/** Limpeza e conferência dos textos do treino. */
final class TextoDeTreino {

  private static final int MAXIMO = 200;

  private TextoDeTreino() {}

  /** Uma passada por ponta: o texto ainda não tem o tamanho conferido. */
  static String limpar(String texto) {
    if (texto == null) {
      return "";
    }
    int inicio = 0;
    int fim = texto.length();
    while (inicio < fim && emBranco(texto.charAt(inicio))) {
      inicio++;
    }
    while (fim > inicio && emBranco(texto.charAt(fim - 1))) {
      fim--;
    }
    return texto.substring(inicio, fim);
  }

  /** O White_Space do Unicode, com o espaço inquebrável que {@code strip} mantém. */
  private static boolean emBranco(char c) {
    return Character.isSpaceChar(c) || (c >= '\t' && c <= '\r') || c == '\u0085';
  }

  /** O que identifica um nome, sem diferenciar maiúsculas, pontas nem a forma do acento. */
  static String chave(String nome) {
    return Normalizer.normalize(limpar(nome).toLowerCase(Locale.ROOT), Normalizer.Form.NFC);
  }

  static String obrigatorio(String texto, String campo, Map<String, String> erros) {
    String limpo = limpar(texto);
    if (limpo.isEmpty()) {
      erros.put(campo, "Informe o nome.");
    }
    return conferir(limpo, campo, erros);
  }

  /** Em branco vira {@code null}. */
  static String opcional(String texto, String campo, Map<String, String> erros) {
    String limpo = conferir(limpar(texto), campo, erros);
    return limpo.isEmpty() ? null : limpo;
  }

  /** O nulo, que o PostgreSQL recusa, e a metade solta de um par, que viraria {@code ?}. */
  private static boolean naoGravavel(int c) {
    return c == 0 || (c >= Character.MIN_SURROGATE && c <= Character.MAX_SURROGATE);
  }

  private static String conferir(String limpo, String campo, Map<String, String> erros) {
    if (limpo.codePointCount(0, limpo.length()) > MAXIMO) {
      erros.put(campo, "Use até " + MAXIMO + " caracteres.");
    } else if (limpo.codePoints().anyMatch(TextoDeTreino::naoGravavel)) {
      erros.put(campo, "O texto tem caracteres inválidos.");
    }
    return limpo;
  }
}
