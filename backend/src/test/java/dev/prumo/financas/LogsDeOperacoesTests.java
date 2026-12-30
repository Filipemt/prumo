package dev.prumo.financas;

import static org.assertj.core.api.Assertions.assertThat;

import dev.prumo.LinhasDoLog;
import java.util.UUID;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;

@ExtendWith(OutputCaptureExtension.class)
class LogsDeOperacoesTests extends TesteDeFinancas {

  @Test
  @DisplayName("Cada pedido das finanças tem um resultado, com o id e sem valor nem texto")
  void operacoes(CapturedOutput saida) {
    int inicio = saida.getAll().length();
    long id = criarId("GASTO", "7391.53", null);
    dona.get("/api/financas/categorias");
    idsListados(dona, "mes=2026-12");
    dona.get(LANCAMENTOS + "/" + id);
    dona.get("/api/financas/resumo");
    editar(dona, id, corpo("GASTO", "8462.17", "2026-12-22"));
    excluir(dona, id);

    String comId = " ms, id " + id + ")";
    assertThat(LinhasDoLog.resultados(saida, inicio))
        .containsExactly(
            "INFO Lançamento criado com sucesso (201, N" + comId,
            "INFO Categorias consultadas com sucesso (200, N ms)",
            "INFO Lançamentos consultados com sucesso (200, N ms)",
            "INFO Lançamento consultado com sucesso (200, N ms)",
            "INFO Resumo financeiro consultado com sucesso (200, N ms)",
            "INFO Lançamento editado com sucesso (200, N" + comId,
            "INFO Lançamento excluído com sucesso (200, N" + comId);
  }

  @Test
  @DisplayName("O ajuste é registrado sem o valor, inclusive quando não há o que gravar")
  void ajuste(CapturedOutput saida) {
    String pedido = "{\"tipo\":\"AJUSTE_SALDO\",\"valorReal\":6183.29}";
    int inicio = saida.getAll().length();
    dona.post("/api/financas/ajustes", pedido);
    dona.post("/api/financas/ajustes", pedido);

    long id = jdbc.sql("select id from lancamento").query(Long.class).single();
    assertThat(LinhasDoLog.resultados(saida, inicio))
        .containsExactly(
            "INFO Ajuste de saldo concluído com sucesso (201, N ms, id " + id + ")",
            "INFO Ajuste sem diferença, nada gravado",
            "INFO Ajuste de saldo concluído com sucesso (200, N ms)");
  }

  @Test
  @DisplayName("O pedido repetido é registrado como já gravado, sem valor nem chave")
  void pedidoRepetido(CapturedOutput saida) {
    String chave = UUID.randomUUID().toString();
    String pedido = corpo("GASTO", "7391.53", null);
    int inicio = saida.getAll().length();

    enviarComChave(chave, pedido);
    enviarComChave(chave, pedido);
    enviarComChave(chave, corpo("GASTO", "11.00", null));

    long id = jdbc.sql("select id from lancamento").query(Long.class).single();
    String comId = " ms, id " + id + ")";
    assertThat(LinhasDoLog.resultados(saida, inicio))
        .containsExactly(
            "INFO Lançamento criado com sucesso (201, N" + comId,
            "INFO Lançamento já gravado, pedido repetido",
            "INFO Lançamento criado com sucesso (200, N" + comId,
            "WARN Não foi possível criar um lançamento: conflito (409, N ms)");
  }

  private int enviarComChave(String chave, String pedido) {
    dona.get("/api/auth/me");
    return dona.send(
            "POST",
            LANCAMENTOS,
            pedido,
            "X-XSRF-TOKEN",
            dona.cookie("XSRF-TOKEN"),
            "Idempotency-Key",
            chave)
        .statusCode();
  }

  @Test
  @DisplayName("Escrita desfeita no commit não é registrada como feita")
  void commitDesfeito(CapturedOutput saida) {
    jdbc.sql(
            """
            create function recusar_commit() returns trigger language plpgsql as
            $$ begin raise exception 'recusado'; end $$
            """)
        .update();
    jdbc.sql(
            """
            create constraint trigger recusa_no_commit after insert on lancamento
            deferrable initially deferred for each row execute function recusar_commit()
            """)
        .update();
    try {
      assertThat(dona.post(LANCAMENTOS, corpo("GASTO", "10.00", null)).statusCode()).isEqualTo(500);
    } finally {
      jdbc.sql("drop trigger recusa_no_commit on lancamento").update();
      jdbc.sql("drop function recusar_commit()").update();
    }

    assertThat(LinhasDoLog.resultados(saida, 0))
        .contains("ERROR Falha ao criar um lançamento: erro interno (500, N ms)")
        .noneMatch(linha -> linha.contains("com sucesso (201"));
  }
}
