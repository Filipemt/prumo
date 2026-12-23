package dev.prumo.financas;

import static org.assertj.core.api.Assertions.assertThat;

import dev.prumo.conta.TestBrowser;
import java.net.http.HttpResponse;
import java.util.List;
import java.util.concurrent.CompletableFuture;
import java.util.function.Supplier;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

class SaldoInvestidoTests extends TesteDeFinancas {

  private static final String HOJE = "2026-12-22";

  @AfterEach
  void removeAtraso() {
    jdbc.sql("drop trigger if exists atraso_no_commit on lancamento").update();
    jdbc.sql("drop function if exists atrasar_commit()").update();
  }

  @Test
  @DisplayName("CA7: resgate maior que o investido é recusado, e o igual é aceito")
  void criarResgate() {
    criar(dona, "INVESTIMENTO", "100.00", null);

    assertRecusado(dona.post(LANCAMENTOS, corpo("RESGATE", "100.01", null)));
    assertThat(gravados()).isOne();
    assertTotais(criar(dona, "RESGATE", "100.00", null).get("totais"), "0", "0", "0");
  }

  @Test
  @DisplayName("CA7: editar o investimento ou o resgate não pode deixar o investido negativo")
  void editar() {
    long investimento = criarId("INVESTIMENTO", "100.00", null);
    long resgate = criarId("RESGATE", "60.00", null);

    assertRecusado(editar(dona, investimento, corpo("INVESTIMENTO", "59.99", HOJE)));
    assertRecusado(editar(dona, investimento, corpo("RECEITA", "100.00", HOJE)));
    assertRecusado(editar(dona, resgate, corpo("RESGATE", "100.01", HOJE)));

    assertThat(json(dona.get(LANCAMENTOS + "/" + investimento)).get("valor").decimalValue())
        .isEqualByComparingTo("100.00");
    assertThat(editar(dona, investimento, corpo("INVESTIMENTO", "60.00", HOJE)).statusCode())
        .isEqualTo(200);
  }

  @Test
  @DisplayName(
      "CA7: excluir o investimento já resgatado é recusado; excluir o resgate antes libera")
  void excluir() {
    long investimento = criarId("INVESTIMENTO", "100.00", null);
    long resgate = criarId("RESGATE", "60.00", null);

    assertRecusado(excluir(dona, investimento));
    assertThat(gravados()).isEqualTo(2);

    assertThat(excluir(dona, resgate).statusCode()).isEqualTo(200);
    assertThat(excluir(dona, investimento).statusCode()).isEqualTo(200);
  }

  @Test
  @DisplayName("CA7: o investimento de outra pessoa não cobre o meu resgate")
  void porDono() {
    criar(entrar("outra@example.com"), "INVESTIMENTO", "100.00", null);

    assertRecusado(dona.post(LANCAMENTOS, corpo("RESGATE", "1", null)));
  }

  @Test
  @DisplayName("CA7: dois resgates ao mesmo tempo não deixam o investido negativo")
  void resgatesSimultaneos() {
    criar(dona, "INVESTIMENTO", "100.00", null);
    String resgate = corpo("RESGATE", "60.00", null);
    TestBrowser outraAba = entrar("dona@example.com");

    List<Integer> status =
        aoMesmoTempo(
            () -> dona.post(LANCAMENTOS, resgate), () -> outraAba.post(LANCAMENTOS, resgate));

    assertThat(status).containsExactlyInAnyOrder(201, 409);
    assertThat(investido()).isEqualByComparingTo("40.00");
  }

  @Test
  @DisplayName("CA7: excluir um investimento e resgatar ao mesmo tempo não passa dos dois")
  void excluirEResgatarSimultaneos() {
    long investimento = criarId("INVESTIMENTO", "100.00", null);
    String resgate = corpo("RESGATE", "60.00", null);
    TestBrowser outraAba = entrar("dona@example.com");

    List<Integer> status =
        aoMesmoTempo(() -> excluir(dona, investimento), () -> outraAba.post(LANCAMENTOS, resgate));

    assertThat(status).containsOnlyOnce(409);
    assertThat(investido()).isGreaterThanOrEqualTo(java.math.BigDecimal.ZERO);
  }

  @Test
  @DisplayName("CA7: duas edições simultâneas de resgates não deixam o investido negativo")
  void edicoesSimultaneas() {
    criar(dona, "INVESTIMENTO", "100.00", null);
    long primeiro = criarId("RESGATE", "10.00", null);
    long segundo = criarId("RESGATE", "10.00", null);
    String maior = corpo("RESGATE", "60.00", HOJE);
    TestBrowser outraAba = entrar("dona@example.com");

    List<Integer> status =
        aoMesmoTempo(() -> editar(dona, primeiro, maior), () -> editar(outraAba, segundo, maior));

    assertThat(status).containsExactlyInAnyOrder(200, 409);
    assertThat(investido()).isEqualByComparingTo("30.00");
  }

  @Test
  @DisplayName("CA7: simultâneos que só juntos negativam um dia, com o total positivo")
  void resgatesSimultaneosEmDatasDiferentes() {
    criar(dona, "INVESTIMENTO", "100.00", "2026-12-01");
    criar(dona, "INVESTIMENTO", "100.00", "2026-12-20");
    String dia5 = corpo("RESGATE", "60.00", "2026-12-05");
    String dia10 = corpo("RESGATE", "60.00", "2026-12-10");
    TestBrowser outraAba = entrar("dona@example.com");

    List<Integer> status =
        aoMesmoTempo(() -> dona.post(LANCAMENTOS, dia5), () -> outraAba.post(LANCAMENTOS, dia10));

    assertThat(status).containsExactlyInAnyOrder(201, 409);
    assertThat(gravados()).isEqualTo(3);
  }

  @Test
  @DisplayName("CA7: adiar o investimento e resgatar antes, ao mesmo tempo, não passam os dois")
  void adiarEResgatarSimultaneos() {
    long investimento = criarId("INVESTIMENTO", "100.00", "2026-12-01");
    String adiado = corpo("INVESTIMENTO", "100.00", "2026-12-20");
    String resgate = corpo("RESGATE", "60.00", "2026-12-05");
    TestBrowser outraAba = entrar("dona@example.com");

    List<Integer> status =
        aoMesmoTempo(
            () -> editar(dona, investimento, adiado), () -> outraAba.post(LANCAMENTOS, resgate));

    assertThat(status).containsOnlyOnce(409);
  }

  /**
   * Segura cada transação já conferida e ainda não confirmada: sem exclusão mútua, as duas passam
   * pela conferência sem ver uma à outra, em toda execução, e não só quando o acaso ajuda.
   */
  private List<Integer> aoMesmoTempo(
      Supplier<HttpResponse<String>> um, Supplier<HttpResponse<String>> outro) {
    jdbc.sql(
            """
            create function atrasar_commit() returns trigger language plpgsql as
            $$ begin perform pg_sleep(1); return null; end $$
            """)
        .update();
    jdbc.sql(
            """
            create constraint trigger atraso_no_commit after insert or update or delete
            on lancamento deferrable initially deferred
            for each row execute function atrasar_commit()
            """)
        .update();
    var primeiro = CompletableFuture.supplyAsync(um);
    var segundo = CompletableFuture.supplyAsync(outro);
    return List.of(primeiro.join().statusCode(), segundo.join().statusCode());
  }

  private java.math.BigDecimal investido() {
    return jdbc.sql(
            """
            select sum(case tipo when 'INVESTIMENTO' then valor when 'RESGATE' then -valor
                       else 0 end) from lancamento
            """)
        .query(java.math.BigDecimal.class)
        .single();
  }

  private void assertRecusado(HttpResponse<String> resposta) {
    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(409);
    assertThat(json(resposta).get("detail").asString())
        .startsWith("O saldo investido ficaria negativo em ");
  }
}
