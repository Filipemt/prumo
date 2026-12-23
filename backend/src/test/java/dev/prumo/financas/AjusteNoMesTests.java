package dev.prumo.financas;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.JsonNode;

class AjusteNoMesTests extends TesteDeAjuste {

  @Test
  @DisplayName("CA4: depois de um ajuste, um gasto com data anterior diminui o saldo")
  void gastoRetroativo() {
    ajustar(SALDO, "1000.00");

    criar(dona, "GASTO", "40.00", "2026-10-05");

    assertSaldos("960.00", "0");
    assertValores(resumo("2026-10"), "-40.00", "0", "0", "40.00");
  }

  @Test
  @DisplayName("CA5: o ajuste não conta como receita, gasto nem valor investido no mês")
  void foraDasSomasDoMes() {
    criar(dona, "INVESTIMENTO", "100.00", "2026-12-01");
    ajustar(SALDO, "300.00");
    ajustar(INVESTIDO, "150.00");

    JsonNode mes = resumo(dona, "");

    assertValores(mes, "300.00", "150.00", "100.00", "0");
    assertThat(mes.get("categorias")).isEmpty();
    assertThat(mes.get("hoje").get("gasto").decimalValue()).isEqualByComparingTo("0");
    assertThat(mes.get("hoje").get("quantidade").asLong()).isZero();
    assertThat(mes.get("hoje").get("gastos")).isEmpty();
  }

  @Test
  @DisplayName("o ajuste aparece na listagem, nos últimos lançamentos e conta no primeiro mês")
  void apareceComoLancamento() {
    long saldo = ajusteId(SALDO, "-5.00");
    long investido = ajusteId(INVESTIDO, "8.00");

    assertThat(idsListados(dona, "mes=2026-12")).containsExactly(investido, saldo);
    JsonNode mes = resumo(dona, "");
    assertThat(ids(mes.get("ultimosLancamentos"))).containsExactly(investido, saldo);
    assertThat(mes.get("primeiroMes").asString()).isEqualTo("2026-12");
    assertThat(json(dona.get(LANCAMENTOS + "/" + saldo)).get("valor").decimalValue())
        .isEqualByComparingTo("-5.00");
  }

  @Test
  @DisplayName("cada lançamento traz o efeito dele no saldo, com sinal")
  void efeitoNoSaldo() {
    criar(dona, "RECEITA", "100.00", "2026-12-01");
    criar(dona, "GASTO", "20.00", "2026-12-02");
    criar(dona, "INVESTIMENTO", "50.00", "2026-12-03");
    criar(dona, "RESGATE", "8.00", "2026-12-04");
    JsonNode doSaldo = ajustar(SALDO, "26.00");
    ajustar(INVESTIDO, "12.00");

    assertThat(doSaldo.get("lancamento").get("efeitoNoSaldo").decimalValue())
        .isEqualByComparingTo("-12.00");
    assertThat(linhas(json(dona.get(LANCAMENTOS + "?mes=2026-12")).get("itens")))
        .containsExactly(
            "AJUSTE_INVESTIDO -30.00 0.00",
            "AJUSTE_SALDO -12.00 -12.00",
            "RESGATE 8.00 8.00",
            "INVESTIMENTO 50.00 -50.00",
            "GASTO 20.00 -20.00",
            "RECEITA 100.00 100.00");
  }

  /** "tipo valor efeitoNoSaldo". */
  private static List<String> linhas(JsonNode itens) {
    List<String> linhas = new ArrayList<>();
    itens.forEach(item ->
        linhas.add(
            "%s %s %s"
                .formatted(
                    item.get("tipo").asString(),
                    item.get("valor").decimalValue().setScale(2).toPlainString(),
                    item.get("efeitoNoSaldo").decimalValue().setScale(2).toPlainString())));
    return linhas;
  }
}
