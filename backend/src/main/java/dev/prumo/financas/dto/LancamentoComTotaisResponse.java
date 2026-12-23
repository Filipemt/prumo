package dev.prumo.financas.dto;

import dev.prumo.financas.model.LancamentoComTotais;

public record LancamentoComTotaisResponse(LancamentoResponse lancamento, TotaisResponse totais) {

  public static LancamentoComTotaisResponse de(LancamentoComTotais resultado) {
    return new LancamentoComTotaisResponse(
        LancamentoResponse.de(resultado.lancamento()), TotaisResponse.de(resultado.totais()));
  }
}
