package dev.prumo.financas.dto;

import dev.prumo.financas.model.GastoPorCategoria;
import dev.prumo.financas.model.GastosDoDia;
import dev.prumo.financas.model.Resumo;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;

public record ResumoResponse(
    YearMonth mes,
    YearMonth mesAtual,
    YearMonth primeiroMes,
    BigDecimal saldo,
    BigDecimal saldoInvestido,
    BigDecimal investidoNoMes,
    BigDecimal gastoDoMes,
    Hoje hoje,
    List<Categoria> categorias,
    List<LancamentoResponse> ultimosLancamentos) {

  public record Hoje(
      LocalDate data, BigDecimal gasto, long quantidade, List<LancamentoResponse> gastos) {

    static Hoje de(GastosDoDia dia) {
      return new Hoje(
          dia.data(),
          dia.gasto(),
          dia.quantidade(),
          dia.gastos().stream().map(LancamentoResponse::de).toList());
    }
  }

  public record Categoria(
      CategoriaResponse categoria, BigDecimal total, int percentual, int percentualDaMaior) {

    static Categoria de(GastoPorCategoria gasto) {
      return new Categoria(
          CategoriaResponse.de(gasto.categoria()),
          gasto.total(),
          gasto.percentual(),
          gasto.percentualDaMaior());
    }
  }

  public static ResumoResponse de(Resumo resumo) {
    return new ResumoResponse(
        resumo.totais().mes(),
        resumo.mesAtual(),
        resumo.primeiroMes(),
        resumo.totais().saldo(),
        resumo.totais().saldoInvestido(),
        resumo.investidoNoMes(),
        resumo.totais().gastoDoMes(),
        resumo.hoje() == null ? null : Hoje.de(resumo.hoje()),
        resumo.categorias().stream().map(Categoria::de).toList(),
        resumo.ultimosLancamentos().stream().map(LancamentoResponse::de).toList());
  }
}
