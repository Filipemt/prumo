package dev.prumo.financas.dto;

import dev.prumo.financas.model.Lancamento;
import dev.prumo.financas.model.Pagina;
import java.util.List;

public record PaginaResponse(
    List<LancamentoResponse> itens, int pagina, int tamanho, long totalItens, long totalPaginas) {

  public static PaginaResponse de(Pagina<Lancamento> pagina) {
    return new PaginaResponse(
        pagina.itens().stream().map(LancamentoResponse::de).toList(),
        pagina.pagina(),
        pagina.tamanho(),
        pagina.totalItens(),
        pagina.totalPaginas());
  }
}
