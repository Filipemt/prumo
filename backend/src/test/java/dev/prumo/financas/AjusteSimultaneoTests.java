package dev.prumo.financas;

import static org.assertj.core.api.Assertions.assertThat;

import dev.prumo.conta.TestBrowser;
import java.net.http.HttpResponse;
import java.util.concurrent.CompletableFuture;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

/** PostgreSQL real, com o commit atrasado para as duas escritas se sobreporem. */
class AjusteSimultaneoTests extends TesteDeAjuste {

  @Test
  @DisplayName("dois ajustes ao mesmo tempo terminam no valor informado, não no dobro")
  void doisAjustes() {
    TestBrowser outraAba = entrar("dona@example.com");
    atrasarCommit();

    var um = CompletableFuture.supplyAsync(() -> informar(dona, SALDO, "100.00"));
    var outro = CompletableFuture.supplyAsync(() -> informar(outraAba, SALDO, "100.00"));

    assertThat(um.join().statusCode() + outro.join().statusCode()).isEqualTo(201 + 200);
    assertThat(gravados()).isOne();
    assertSaldos("100.00", "0");
  }

  @Test
  @DisplayName("ajuste pedido enquanto um lançamento é gravado parte do saldo já com ele")
  void duranteUmLancamento() {
    TestBrowser outraAba = entrar("dona@example.com");
    String gasto = corpo("GASTO", "10.00", "2026-12-22");
    atrasarCommit();
    var lancamento = CompletableFuture.supplyAsync(() -> outraAba.post(LANCAMENTOS, gasto));
    esperarCommitEmAndamento(lancamento);

    ajustar(SALDO, "100.00");

    assertThat(lancamento.join().statusCode()).isEqualTo(201);
    assertSaldos("100.00", "0");
  }

  @Test
  @DisplayName("lançamento pedido durante um ajuste entra depois dele")
  void lancamentoDuranteOAjuste() {
    TestBrowser outraAba = entrar("dona@example.com");
    String gasto = corpo("GASTO", "10.00", "2026-12-22");
    atrasarCommit();
    var ajuste = CompletableFuture.supplyAsync(() -> informar(dona, SALDO, "100.00"));
    esperarCommitEmAndamento(ajuste);

    assertThat(outraAba.post(LANCAMENTOS, gasto).statusCode()).isEqualTo(201);

    assertTotais(json(ajuste.join()).get("totais"), "100.00", "0", "0");
    assertSaldos("90.00", "0");
  }

  /** Volta quando a escrita já gravou e conferiu, e ainda não confirmou. */
  private void esperarCommitEmAndamento(CompletableFuture<HttpResponse<String>> escrita) {
    long limite = System.nanoTime() + 10_000_000_000L;
    while (jdbc.sql("select count(*) from pg_stat_activity where wait_event = 'PgSleep'")
            .query(Long.class)
            .single()
        == 0) {
      assertThat(escrita).isNotDone();
      assertThat(System.nanoTime()).isLessThan(limite);
      Thread.onSpinWait();
    }
  }
}
