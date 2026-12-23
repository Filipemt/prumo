package dev.prumo.financas;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.doAnswer;

import dev.prumo.financas.repository.LancamentoRepository;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.atomic.AtomicBoolean;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import tools.jackson.databind.JsonNode;

/** O repositório é o real; o espião só grava, por outra conexão, no meio da consulta. */
class ResumoNoMesmoInstanteTests extends TesteDeResumo {

  @MockitoSpyBean LancamentoRepository lancamentos;

  @Test
  @DisplayName("escrita durante a consulta não aparece em parte dos valores da resposta")
  void mesmoInstante() {
    criar(dona, "RECEITA", "100.00", "2026-12-01");
    criar(dona, "GASTO", "2.00", "2026-12-22");
    long dono = jdbc.sql("select id from usuario").query(Long.class).single();
    AtomicBoolean gravou = new AtomicBoolean();
    doAnswer(
            chamada -> {
              Object somas = chamada.callRealMethod();
              if (gravou.compareAndSet(false, true)) {
                // Outra thread: outra conexão, fora da transação da consulta, já confirmada.
                CompletableFuture.runAsync(() -> gravarPorFora(dono)).join();
              }
              return somas;
            })
        .when(lancamentos)
        .somar(anyLong(), any(), any());

    JsonNode durante = resumo(dona, "");

    assertThat(gravou).isTrue();
    assertValores(durante, "98.00", "0", "0", "2.00");
    assertThat(durante.get("primeiroMes").asString()).isEqualTo("2026-12");
    assertThat(durante.get("categorias").get(0).get("total").decimalValue())
        .isEqualByComparingTo("2.00");
    assertThat(durante.get("hoje").get("quantidade").asLong()).isOne();
    assertThat(durante.get("hoje").get("gastos")).hasSize(1);
    assertThat(durante.get("ultimosLancamentos")).hasSize(2);
    JsonNode depois = resumo(dona, "");
    assertValores(depois, "89.00", "0", "0", "10.00");
    assertThat(depois.get("primeiroMes").asString()).isEqualTo("2026-01");
  }

  private void gravarPorFora(long dono) {
    jdbc.sql(
            """
            insert into lancamento (usuario_id, tipo, valor, categoria_id, data)
            values (:dono, 'GASTO', 8.00, :categoria, date '2026-12-22'),
                   (:dono, 'GASTO', 1.00, :categoria, date '2026-01-01')
            """)
        .param("dono", dono)
        .param("categoria", categoria("Mercado"))
        .update();
  }
}
