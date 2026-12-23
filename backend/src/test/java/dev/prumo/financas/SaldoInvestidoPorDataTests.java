package dev.prumo.financas;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.http.HttpResponse;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

/** O investido é conferido no fim de cada dia, e não só no total de hoje. */
class SaldoInvestidoPorDataTests extends TesteDeFinancas {

  @Test
  @DisplayName("CA7: resgate com data anterior ao investimento é recusado, com o dia na mensagem")
  void resgateAntesDoInvestimento() {
    criar(dona, "INVESTIMENTO", "100.00", "2026-12-10");

    HttpResponse<String> resposta =
        dona.post(LANCAMENTOS, corpo("RESGATE", "100.00", "2026-12-05"));

    assertRecusado(resposta, "05/12/2026");
    assertThat(gravados()).isOne();
  }

  @Test
  @DisplayName("CA7: a recusa vale mesmo com o total final positivo e atravessando meses")
  void totalPositivoNaoBasta() {
    criar(dona, "INVESTIMENTO", "100.00", "2026-11-10");
    criar(dona, "INVESTIMENTO", "500.00", "2026-12-20");

    assertRecusado(dona.post(LANCAMENTOS, corpo("RESGATE", "100.01", "2026-11-10")), "10/11/2026");
    assertRecusado(dona.post(LANCAMENTOS, corpo("RESGATE", "0.01", "2026-10-31")), "31/10/2026");
    criar(dona, "RESGATE", "100.00", "2026-11-10");
  }

  @Test
  @DisplayName("CA7: mudar a data do investimento ou do resgate não pode inverter a ordem deles")
  void mudarData() {
    long investimento = criarId("INVESTIMENTO", "100.00", "2026-12-05");
    long resgate = criarId("RESGATE", "100.00", "2026-12-10");

    assertRecusado(
        editar(dona, investimento, corpo("INVESTIMENTO", "100.00", "2026-12-11")), "10/12/2026");
    assertRecusado(editar(dona, resgate, corpo("RESGATE", "100.00", "2026-12-04")), "04/12/2026");
    assertThat(
            editar(dona, investimento, corpo("INVESTIMENTO", "100.00", "2026-12-10")).statusCode())
        .isEqualTo(200);
  }

  @Test
  @DisplayName("CA7: reduzir, excluir ou trocar o tipo do investimento que sustenta um resgate")
  void investimentoQueSustenta() {
    long sustenta = criarId("INVESTIMENTO", "100.00", "2026-12-01");
    criarId("RESGATE", "60.00", "2026-12-05");
    criarId("INVESTIMENTO", "500.00", "2026-12-10");
    long receita = criarId("RECEITA", "10.00", "2026-11-01");

    assertRecusado(
        editar(dona, sustenta, corpo("INVESTIMENTO", "59.99", "2026-12-01")), "05/12/2026");
    assertRecusado(excluir(dona, sustenta), "05/12/2026");
    assertRecusado(editar(dona, sustenta, corpo("RECEITA", "100.00", "2026-12-01")), "05/12/2026");
    assertRecusado(editar(dona, receita, corpo("RESGATE", "10.00", "2026-11-01")), "01/11/2026");
    assertThat(gravados()).isEqualTo(4);
    assertThat(editar(dona, sustenta, corpo("INVESTIMENTO", "60.00", "2026-12-01")).statusCode())
        .isEqualTo(200);
  }

  @Test
  @DisplayName("CA7: no mesmo dia, investimento e resgate valem juntos, em qualquer ordem")
  void mesmoDia() {
    long anterior = criarId("INVESTIMENTO", "100.00", "2026-12-01");
    criarId("RESGATE", "100.00", "2026-12-10");
    criarId("INVESTIMENTO", "100.00", "2026-12-10");

    // Sobra o resgate criado antes do investimento do mesmo dia.
    assertThat(excluir(dona, anterior).statusCode()).isEqualTo(200);
  }

  private void assertRecusado(HttpResponse<String> resposta, String dia) {
    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(409);
    assertThat(json(resposta).get("instance").asString()).startsWith(LANCAMENTOS);
    assertThat(json(resposta).get("detail").asString())
        .isEqualTo(
            "O saldo investido ficaria negativo em "
                + dia
                + ": até esse dia, os resgates passariam dos investimentos.");
  }
}
