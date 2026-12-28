package dev.prumo.treino.service;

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

  /** O que identifica um nome, sem diferenciar maiúsculas nem pontas. */
  static String chave(String nome) {
    return limpar(nome).toLowerCase(Locale.ROOT);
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

  private static String conferir(String limpo, String campo, Map<String, String> erros) {
    if (limpo.codePointCount(0, limpo.length()) > MAXIMO) {
      erros.put(campo, "Use até " + MAXIMO + " caracteres.");
    } else if (limpo.indexOf('\0') >= 0) {
      // O PostgreSQL não guarda o caractere nulo em texto.
      erros.put(campo, "O texto tem caracteres inválidos.");
    }
    return limpo;
  }
}
