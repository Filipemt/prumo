package dev.prumo.treino;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.concurrent.CompletableFuture;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

/**
 * Escritas simultâneas do mesmo dono. Um gatilho segura a confirmação do primeiro pedido, para o
 * segundo chegar no meio dele sem depender de sorte.
 */
class ConcorrenciaTests extends TesteDeTreino {

  @Test
  @DisplayName("CA7: excluir durante a escolha do dia não deixa o dia com a ficha excluída")
  void exclusaoDuranteAEscolha() {
    long id = criar("A");
    atrasar("plano_semana", "insert");
    dona.get("/api/auth/me");

    CompletableFuture<HttpResponse<String>> escolha =
        CompletableFuture.supplyAsync(() -> escolher(dona, "SEGUNDA", id));
    esperarOAtraso();
    HttpResponse<String> exclusao = excluir(dona, id);

    assertThat(escolha.join().statusCode()).isEqualTo(200);
    assertThat(exclusao.statusCode()).as(exclusao.body()).isEqualTo(204);
    assertThat(semana(dona)).startsWith("SEGUNDA=- ");
    assertThat(contar("plano_semana")).isZero();
  }

  @Test
  @DisplayName("CA7: escolher o dia durante a exclusão recebe 404 e o dia fica em descanso")
  void escolhaDuranteAExclusao() {
    long id = criar("A");
    atrasar("ficha", "update");
    dona.get("/api/auth/me");

    CompletableFuture<HttpResponse<String>> exclusao =
        CompletableFuture.supplyAsync(() -> excluir(dona, id));
    esperarOAtraso();
    HttpResponse<String> escolha = escolher(dona, "SEGUNDA", id);

    assertThat(exclusao.join().statusCode()).isEqualTo(204);
    assertThat(escolha.statusCode()).as(escolha.body()).isEqualTo(404);
    assertThat(contar("plano_semana")).isZero();
  }

  private void atrasar(String tabela, String operacao) {
    jdbc.sql(
            """
            create function atrasar_treino() returns trigger language plpgsql as
            $$ begin perform pg_sleep(1); return null; end $$
            """)
        .update();
    jdbc.sql(
            ("create constraint trigger atraso_de_treino after %s on %s deferrable initially"
                    + " deferred for each row execute function atrasar_treino()")
                .formatted(operacao, tabela))
        .update();
  }

  /** Até o primeiro pedido estar parado no gatilho, já com a escrita feita e sem confirmar. */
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
    for (String tabela : new String[] {"plano_semana", "ficha"}) {
      jdbc.sql("drop trigger if exists atraso_de_treino on " + tabela).update();
    }
    jdbc.sql("drop function if exists atrasar_treino()").update();
  }
}
