package dev.prumo.financas;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.UUID;
import java.util.stream.Collectors;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;

@ExtendWith(OutputCaptureExtension.class)
class LogsDeOperacoesTests extends TesteDeFinancas {

  private long usuario() {
    return jdbc.sql("select id from usuario").query(Long.class).single();
  }

  /**
   * Só o texto das linhas da aplicação. Hash de contêiner, porta, processo e horário têm números
   * que podem coincidir com os valores do teste.
   */
  private static String mensagens(CapturedOutput saida) {
    return saida
        .getAll()
        .lines()
        .filter(linha -> linha.matches(".* (dev|d)\\.(prumo|p)\\..* : .*"))
        .map(linha -> linha.substring(linha.indexOf(" : ") + 3))
        .collect(Collectors.joining("\n"));
  }

  @Test
  @DisplayName("Cada consulta e escrita das finanças é registrada uma vez, sem valor nem texto")
  void operacoes(CapturedOutput saida) {
    long u = usuario();
    long id = criarId("GASTO", "7391.53", null);
    assertThat(dona.get("/api/financas/categorias").statusCode()).isEqualTo(200);
    idsListados(dona, "mes=2026-12");
    assertThat(dona.get(LANCAMENTOS + "/" + id).statusCode()).isEqualTo(200);
    assertThat(dona.get("/api/financas/resumo").statusCode()).isEqualTo(200);
    assertThat(editar(dona, id, corpo("GASTO", "8462.17", "2026-12-22")).statusCode())
        .isEqualTo(200);
    assertThat(excluir(dona, id).statusCode()).isEqualTo(200);

    String registro = "(usuário " + u + ", id " + id + ")";
    assertThat(saida)
        .containsOnlyOnce("Lançamento criado " + registro)
        .containsOnlyOnce("Consulta de categorias (usuário " + u + ", itens ")
        .containsOnlyOnce("Consulta de lançamentos (usuário " + u + ", itens 1)")
        .containsOnlyOnce("Consulta de lançamento " + registro)
        .containsOnlyOnce("Consulta de resumo (usuário " + u + ")")
        .containsOnlyOnce("Lançamento editado " + registro)
        .containsOnlyOnce("Lançamento excluído " + registro);
    assertThat(mensagens(saida))
        // Uma linha de cada serviço: o filtro não pode deixar de ver um deles sem o teste falhar.
        .contains("Lançamento criado " + registro, "Consulta de resumo (usuário " + u + ")")
        .doesNotContain("7391", "8462", "item fictício", "Mercado", "2026-12");
  }

  @Test
  @DisplayName("O ajuste é registrado sem o valor, inclusive quando não há o que gravar")
  void ajuste(CapturedOutput saida) {
    String pedido = "{\"tipo\":\"AJUSTE_SALDO\",\"valorReal\":6183.29}";
    assertThat(dona.post("/api/financas/ajustes", pedido).statusCode()).isEqualTo(201);
    assertThat(dona.post("/api/financas/ajustes", pedido).statusCode()).isEqualTo(200);

    assertThat(saida)
        .containsOnlyOnce("Ajuste criado (usuário " + usuario() + ", id ")
        .containsOnlyOnce("Ajuste sem diferença, nada gravado (usuário " + usuario() + ")");
    assertThat(mensagens(saida)).contains("Ajuste criado").doesNotContain("6183");
  }

  @Test
  @DisplayName("O pedido repetido é registrado como já gravado, sem valor nem chave")
  void pedidoRepetido(CapturedOutput saida) {
    String chave = UUID.randomUUID().toString();
    String pedido = corpo("GASTO", "7391.53", null);

    assertThat(enviarComChave(chave, pedido)).isEqualTo(201);
    assertThat(saida).doesNotContain("Lançamento já gravado");
    assertThat(enviarComChave(chave, pedido)).isEqualTo(200);

    long id = jdbc.sql("select id from lancamento").query(Long.class).single();
    String registro = "(usuário " + usuario() + ", id " + id + ")";
    assertThat(saida)
        .containsOnlyOnce("Lançamento criado " + registro)
        .containsOnlyOnce("Lançamento já gravado, pedido repetido " + registro);
    assertThat(mensagens(saida)).doesNotContain("7391", chave);
  }

  @Test
  @DisplayName("Pedido repetido com outro conteúdo é recusado e não entra no log")
  void pedidoRepetidoRecusado(CapturedOutput saida) {
    String chave = UUID.randomUUID().toString();
    assertThat(enviarComChave(chave, corpo("GASTO", "10.00", null))).isEqualTo(201);

    assertThat(enviarComChave(chave, corpo("GASTO", "11.00", null))).isEqualTo(409);

    assertThat(saida).doesNotContain("Lançamento já gravado");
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

    assertThat(saida).doesNotContain("Lançamento criado");
  }
}
