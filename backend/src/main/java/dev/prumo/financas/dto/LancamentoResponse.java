package dev.prumo.financas.dto;

import dev.prumo.financas.model.Lancamento;
import dev.prumo.financas.model.TipoLancamento;
import java.math.BigDecimal;
import java.time.LocalDate;

public record LancamentoResponse(
    long id,
    TipoLancamento tipo,
    BigDecimal valor,
    CategoriaResponse categoria,
    String descricao,
    LocalDate data,
    BigDecimal efeitoNoSaldo) {

  public static LancamentoResponse de(Lancamento lancamento) {
    return new LancamentoResponse(
        lancamento.id(),
        lancamento.tipo(),
        lancamento.valor(),
        lancamento.categoria() == null ? null : CategoriaResponse.de(lancamento.categoria()),
        lancamento.descricao(),
        lancamento.data(),
        lancamento.efeitoNoSaldo());
  }
}
