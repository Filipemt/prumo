package dev.prumo.tarefas;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.List;
import java.util.concurrent.CompletableFuture;
import java.util.stream.IntStream;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

/**
 * Escritas simultâneas do mesmo dono. Um gatilho atrasa o banco no ponto em que a falta de exclusão
 * mútua apareceria, para o resultado não depender de sorte.
 */
class ConcorrenciaTests extends TesteDeTarefas {

  @Test
  @DisplayName("CA1: criações simultâneas ganham posições diferentes")
  void criacoesSimultaneas() {
    atrasar("tarefa", "insert", "deferrable initially deferred");
    dona.get("/api/auth/me");

    List<CompletableFuture<HttpResponse<String>>> pedidos =
        IntStream.range(0, 4)
            .mapToObj(n ->
                CompletableFuture.supplyAsync(
                    () -> dona.post(TAREFAS, corpo("DIARIA", "Tarefa " + n, null))))
            .toList();

    assertThat(pedidos.stream().map(p -> p.join().statusCode())).containsOnly(201);
    assertThat(jdbc.sql("select count(distinct posicao) from tarefa").query(Long.class).single())
        .isEqualTo(4);
  }

  @Test
  @DisplayName("CA9: editar enquanto se marca não deixa o título antigo na conclusão de hoje")
  void edicaoDuranteAConclusao() {
    long id = diaria("Título antigo");
    atrasar("conclusao", "insert", "deferrable initially deferred");

    CompletableFuture<HttpResponse<String>> marcacao =
        CompletableFuture.supplyAsync(() -> marcar(dona, id, HOJE));
    esperarOAtraso();
    HttpResponse<String> edicao = editar(dona, id, "Título novo", null);

    assertThat(marcacao.join().statusCode()).isEqualTo(200);
    assertThat(edicao.statusCode()).as(edicao.body()).isEqualTo(200);
    assertThat(conclusoes(id)).containsExactly("2026-12-22 Título novo");
  }

  @Test
  @DisplayName("CA11: duas reordenações simultâneas e contrárias são aceitas, sem impasse")
  void reordenacoesSimultaneas() {
    long a = diaria("A");
    long b = diaria("B");
    // Atraso depois de cada linha: sem a trava, cada pedido segura uma e espera a do outro.
    atrasar("tarefa", "update", "not deferrable");

    CompletableFuture<HttpResponse<String>> primeira =
        CompletableFuture.supplyAsync(() -> reordenar(dona, "DIARIA", a, b));
    CompletableFuture<HttpResponse<String>> segunda =
        CompletableFuture.supplyAsync(() -> reordenar(dona, "DIARIA", b, a));

    assertThat(List.of(primeira.join().statusCode(), segunda.join().statusCode()))
        .containsOnly(200);
    assertThat(titulos("diarias")).containsExactlyInAnyOrder("A", "B");
  }

  private void atrasar(String tabela, String operacao, String quando) {
    jdbc.sql(
            """
            create function atrasar_tarefas() returns trigger language plpgsql as
            $$ begin perform pg_sleep(0.5); return null; end $$
            """)
        .update();
    jdbc.sql(
            "create constraint trigger atraso_de_tarefas after %s on %s %s"
                    .formatted(operacao, tabela, quando)
                + " for each row execute function atrasar_tarefas()")
        .update();
  }

  /** Até algum pedido estar parado no gatilho, já com a escrita feita e sem confirmar. */
  private void esperarOAtraso() {
    long limite = System.nanoTime() + Duration.ofSeconds(10).toNanos();
    while (jdbc.sql("select count(*) from pg_stat_activity where wait_event = 'PgSleep'")
            .query(Long.class)
            .single()
        == 0) {
      assertThat(System.nanoTime()).as("nenhum pedido chegou ao gatilho").isLessThan(limite);
      Thread.onSpinWait();
    }
  }

  @AfterEach
  void removeAtraso() {
    for (String tabela : List.of("tarefa", "conclusao")) {
      jdbc.sql("drop trigger if exists atraso_de_tarefas on " + tabela).update();
    }
    jdbc.sql("drop function if exists atrasar_tarefas()").update();
  }
}
