package dev.prumo.financas;

import static org.assertj.core.api.Assertions.assertThat;

import dev.prumo.conta.TestBrowser;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.JsonNode;

class ResumoTests extends TesteDeResumo {

  @Test
  @DisplayName("CA1: o mês atual traz saldos, investido no mês, gasto do mês e os gastos de hoje")
  void mesAtual() {
    criar(dona, "RECEITA", "1000.00", "2026-11-05");
    criar(dona, "INVESTIMENTO", "300.00", "2026-11-06");
    criar(dona, "INVESTIMENTO", "200.00", "2026-12-02");
    criar(dona, "RESGATE", "50.00", "2026-12-03");
    criar(dona, "GASTO", "10.00", "2026-12-21");
    long primeiro = criarId("GASTO", "18.90", "2026-12-22");
    long segundo = criarId("GASTO", "20.00", "2026-12-22");
    criar(dona, "RECEITA", "5.00", "2026-12-22");

    JsonNode resumo = resumo(dona, "");

    assertThat(resumo.get("mes").asString()).isEqualTo("2026-12");
    assertThat(resumo.get("mesAtual").asString()).isEqualTo("2026-12");
    assertValores(resumo, "506.10", "450.00", "150.00", "48.90");
    JsonNode hoje = resumo.get("hoje");
    assertThat(hoje.get("data").asString()).isEqualTo("2026-12-22");
    assertThat(hoje.get("gasto").decimalValue()).isEqualByComparingTo("38.90");
    assertThat(hoje.get("quantidade").asLong()).isEqualTo(2);
    assertThat(ids(hoje.get("gastos"))).containsExactly(segundo, primeiro);
    assertThat(hoje.get("gastos").get(1)).isEqualTo(json(dona.get(LANCAMENTOS + "/" + primeiro)));
    assertThat(resumo(dona, "?mes=2026-12")).isEqualTo(resumo);
  }

  @Test
  @DisplayName("CA1: hoje vira à meia-noite de São Paulo, não à de UTC")
  void viradaDeDia() {
    long ontem = criarId("GASTO", "1.00", "2026-12-21");
    long hoje = criarId("GASTO", "2.00", "2026-12-22");

    relogio.acertar("2026-12-23T02:59:59Z");
    assertThat(ids(resumo(dona, "").get("hoje").get("gastos"))).containsExactly(hoje);

    relogio.acertar("2026-12-23T03:00:00Z");
    JsonNode depois = resumo(dona, "").get("hoje");
    assertThat(depois.get("data").asString()).isEqualTo("2026-12-23");
    assertThat(ids(depois.get("gastos"))).doesNotContain(hoje, ontem).isEmpty();
    assertThat(depois.get("gasto").decimalValue()).isEqualByComparingTo("0");
  }

  @Test
  @DisplayName("CA1: o mês e o ano viram à meia-noite de São Paulo")
  void viradaDeMesEDeAno() {
    criar(dona, "GASTO", "7.00", "2026-12-22");

    relogio.acertar("2027-01-01T02:59:59Z");
    JsonNode antes = resumo(dona, "");
    assertThat(antes.get("mes").asString()).isEqualTo("2026-12");
    assertThat(antes.get("mesAtual").asString()).isEqualTo("2026-12");
    assertThat(dona.get(RESUMO + "?mes=2027-01").statusCode()).isEqualTo(400);

    relogio.acertar("2027-01-01T03:00:00Z");
    JsonNode depois = resumo(dona, "");
    assertThat(depois.get("mes").asString()).isEqualTo("2027-01");
    assertThat(depois.get("mesAtual").asString()).isEqualTo("2027-01");
    assertValores(depois, "-7.00", "0", "0", "0");
    JsonNode dezembro = resumo("2026-12");
    assertThat(dezembro.get("hoje").isNull()).isTrue();
    assertValores(dezembro, "-7.00", "0", "0", "7.00");
  }

  @Test
  @DisplayName("CA2: o mês passado mostra os saldos do último dia dele, sem gasto de hoje")
  void mesPassado() {
    criar(dona, "RECEITA", "1000.00", "2026-10-31");
    criar(dona, "INVESTIMENTO", "100.00", "2026-11-01");
    criar(dona, "GASTO", "30.00", "2026-11-30");
    criar(dona, "RECEITA", "500.00", "2026-12-01");
    criar(dona, "INVESTIMENTO", "400.00", "2026-12-01");

    JsonNode novembro = resumo("2026-11");

    assertThat(novembro.get("mes").asString()).isEqualTo("2026-11");
    assertThat(novembro.get("mesAtual").asString()).isEqualTo("2026-12");
    assertThat(novembro.has("hoje")).isTrue();
    assertThat(novembro.get("hoje").isNull()).isTrue();
    assertValores(novembro, "870.00", "100.00", "100.00", "30.00");
    assertValores(resumo("2026-10"), "1000.00", "0", "0", "0");
  }

  @Test
  @DisplayName("CA2: um lançamento retroativo muda o saldo de fim dos meses seguintes")
  void retroativo() {
    criar(dona, "RECEITA", "100.00", "2026-10-15");
    criar(dona, "RECEITA", "100.00", "2026-11-15");

    criar(dona, "GASTO", "40.00", "2026-09-30");
    criar(dona, "INVESTIMENTO", "10.00", "2026-10-01");

    assertValores(resumo("2026-09"), "-40.00", "0", "0", "40.00");
    assertValores(resumo("2026-10"), "50.00", "10.00", "10.00", "0");
    assertValores(resumo("2026-11"), "150.00", "10.00", "0", "0");
    assertValores(resumo("2026-12"), "150.00", "10.00", "0", "0");
  }

  @Test
  @DisplayName("CA4: investimento e resgate não entram no gasto, nas categorias nem em hoje")
  void investimentoNaoEGasto() {
    criar(dona, "INVESTIMENTO", "500.00", "2026-11-01");
    criar(dona, "INVESTIMENTO", "100.00", "2026-12-22");
    criar(dona, "RESGATE", "450.00", "2026-12-22");
    criar(dona, "RECEITA", "900.00", "2026-12-22");

    JsonNode resumo = resumo("2026-12");

    assertValores(resumo, "750.00", "150.00", "-350.00", "0");
    assertThat(resumo.get("categorias")).isEmpty();
    assertThat(resumo.get("hoje").get("quantidade").asLong()).isZero();
    assertThat(resumo.get("hoje").get("gastos")).isEmpty();
    assertThat(resumo.get("ultimosLancamentos")).hasSize(3);
  }

  @Test
  @DisplayName("CA5: mês sem lançamentos mostra os saldos reais e gasto zero, com 2 casas")
  void mesSemLancamentos() {
    criar(dona, "RECEITA", "80.50", "2026-10-10");
    criar(dona, "INVESTIMENTO", "20.00", "2026-10-10");

    String corpo = dona.get(RESUMO + "?mes=2026-11").body();

    assertThat(corpo)
        .contains("\"saldo\":60.50", "\"saldoInvestido\":20.00")
        .contains("\"investidoNoMes\":0.00", "\"gastoDoMes\":0.00")
        .contains("\"categorias\":[]", "\"ultimosLancamentos\":[]", "\"hoje\":null");
  }

  @Test
  @DisplayName("CA5: sem nenhum lançamento, tudo é zero e não há primeiro mês")
  void semNenhumLancamento() {
    String corpo = dona.get(RESUMO).body();

    assertThat(corpo)
        .contains("\"primeiroMes\":null", "\"saldo\":0.00", "\"saldoInvestido\":0.00")
        .contains("\"investidoNoMes\":0.00", "\"gastoDoMes\":0.00")
        .contains("\"gasto\":0.00", "\"quantidade\":0", "\"gastos\":[]");
  }

  @Test
  @DisplayName("CA6: os 7 últimos do mês, por data e depois o criado por último, e o primeiro mês")
  void ultimosEPrimeiroMes() {
    criar(dona, "RECEITA", "1.00", "2025-03-31");
    criar(dona, "GASTO", "1.00", "2026-11-30");
    long dia1 = criarId("GASTO", "1.00", "2026-12-01");
    long dia20 = criarId("RECEITA", "1.00", "2026-12-20");
    long dia5a = criarId("GASTO", "1.00", "2026-12-05");
    long dia5b = criarId("INVESTIMENTO", "1.00", "2026-12-05");
    long dia5c = criarId("RESGATE", "1.00", "2026-12-05");
    long dia10 = criarId("GASTO", "1.00", "2026-12-10");
    long dia2 = criarId("GASTO", "1.00", "2026-12-02");
    long dia1b = criarId("GASTO", "1.00", "2026-12-01");

    JsonNode dezembro = resumo("2026-12");

    assertThat(ids(dezembro.get("ultimosLancamentos")))
        .containsExactly(dia20, dia10, dia5c, dia5b, dia5a, dia2, dia1b)
        .doesNotContain(dia1);
    assertThat(dezembro.get("primeiroMes").asString()).isEqualTo("2025-03");
    assertThat(resumo("2025-01").get("primeiroMes").asString()).isEqualTo("2025-03");
  }

  @Test
  @DisplayName("CA8: lançamentos de outro dono não entram em nenhum valor")
  void outroDono() {
    TestBrowser outra = entrar("outra@example.com");
    criar(outra, "RECEITA", "900.00", "2020-01-01");
    criar(outra, "INVESTIMENTO", "300.00", "2026-12-01");
    criar(outra, "RESGATE", "100.00", "2026-12-02");
    criar(outra, "GASTO", "70.00", "2026-12-22");
    long meu = criarId("GASTO", "5.00", "2026-12-22");

    JsonNode resumo = resumo(dona, "");

    assertValores(resumo, "-5.00", "0", "0", "5.00");
    assertThat(resumo.get("primeiroMes").asString()).isEqualTo("2026-12");
    assertThat(resumo.get("hoje").get("gasto").decimalValue()).isEqualByComparingTo("5.00");
    assertThat(resumo.get("hoje").get("quantidade").asLong()).isOne();
    assertThat(ids(resumo.get("hoje").get("gastos"))).containsExactly(meu);
    assertThat(ids(resumo.get("ultimosLancamentos"))).containsExactly(meu);
    assertThat(resumo.get("categorias")).hasSize(1);
    assertThat(resumo.get("categorias").get(0).get("total").decimalValue())
        .isEqualByComparingTo("5.00");
    assertValores(resumo(outra, ""), "630.00", "200.00", "200.00", "70.00");
  }
}
