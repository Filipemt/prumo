package dev.prumo.financas.model;

import java.util.List;

/** Um pedaço da lista; a numeração começa em 0. */
public record Pagina<T>(List<T> itens, int pagina, int tamanho, long totalItens) {

  public long totalPaginas() {
    return (totalItens + tamanho - 1) / tamanho;
  }
}
