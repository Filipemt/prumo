package dev.prumo.financas;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.http.HttpResponse;
import java.util.List;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import tools.jackson.databind.JsonNode;

class ListagemTests extends TesteDeFinancas {

  @Test
  @DisplayName("CA10: o mês vem por data e, no mesmo dia, o criado por último primeiro")
  void ordem() {
    long diaCinco = criarId("GASTO", "1", "2026-11-05");
    long diaTrinta = criarId("RECEITA", "1", "2026-11-30");
    long diaCincoDepois = criarId("INVESTIMENTO", "1", "2026-11-05");
    long diaUm = criarId("GASTO", "1", "2026-11-01");
    criar(dona, "GASTO", "1", "2026-10-31");
    criar(dona, "GASTO", "1", "2026-12-01");
    // Editar não muda a ordem de criação.
    editar(dona, diaCinco, corpo("GASTO", "2", "2026-11-05"));

    assertThat(idsListados(dona, "mes=2026-11"))
        .containsExactly(diaTrinta, diaCincoDepois, diaCinco, diaUm);
  }

  @Test
  @DisplayName("CA10: a lista é paginada, sem repetir nem pular lançamentos do mesmo dia")
  void paginacao() {
    List<Long> ids =
        java.util.stream.IntStream.range(0, 5)
            .mapToObj(i -> criarId("GASTO", "1", "2026-12-10"))
            .toList();

    JsonNode segunda = json(dona.get(LANCAMENTOS + "?mes=2026-12&pagina=1&tamanho=2"));

    assertThat(segunda.get("pagina").asInt()).isEqualTo(1);
    assertThat(segunda.get("tamanho").asInt()).isEqualTo(2);
    assertThat(segunda.get("totalItens").asLong()).isEqualTo(5);
    assertThat(segunda.get("totalPaginas").asInt()).isEqualTo(3);
    assertThat(idsListados(dona, "mes=2026-12&tamanho=2")).containsExactly(ids.get(4), ids.get(3));
    assertThat(idsListados(dona, "mes=2026-12&pagina=1&tamanho=2"))
        .containsExactly(ids.get(2), ids.get(1));
    assertThat(idsListados(dona, "mes=2026-12&pagina=2&tamanho=2")).containsExactly(ids.get(0));
    assertThat(idsListados(dona, "mes=2026-12&pagina=2147483647&tamanho=100")).isEmpty();
  }

  @Test
  @DisplayName("CA10: sem parâmetros de página vêm os 20 primeiros; mês vazio vem vazio")
  void padraoEVazio() {
    for (int i = 0; i < 21; i++) {
      criar(dona, "RECEITA", "1", null);
    }

    assertThat(idsListados(dona, "mes=2026-12")).hasSize(20);
    JsonNode vazio = json(dona.get(LANCAMENTOS + "?mes=2026-09"));
    assertThat(vazio.get("itens").size()).isZero();
    assertThat(vazio.get("totalItens").asLong()).isZero();
    assertThat(vazio.get("totalPaginas").asInt()).isZero();
  }

  @Test
  @DisplayName("CA10: o total de itens conta só os meus, do primeiro ao último dia do mês")
  void contagemDaPagina() {
    criar(entrar("outra@example.com"), "RECEITA", "1", "2026-11-15");
    criar(dona, "RECEITA", "1", "2026-10-31");
    criar(dona, "RECEITA", "1", "2026-11-01");
    criar(dona, "RECEITA", "1", "2026-11-30");
    criar(dona, "RECEITA", "1", "2026-12-01");

    JsonNode pagina = json(dona.get(LANCAMENTOS + "?mes=2026-11&tamanho=1"));

    assertThat(pagina.get("totalItens").asLong()).isEqualTo(2);
    assertThat(pagina.get("totalPaginas").asInt()).isEqualTo(2);
  }

  @ParameterizedTest
  @CsvSource({
    "'', mes, Informe o mês.",
    "mes=2026-13, mes, Valor inválido.",
    "mes=%2B999999999-01, mes, Valor inválido.",
    "mes=1899-12, mes, Valor inválido.",
    "mes=2026-12&pagina=-1, pagina, A página começa em 0.",
    "mes=2026-12&pagina=x, pagina, Valor inválido.",
    "mes=2026-12&tamanho=0, tamanho, O tamanho vai de 1 a 100.",
    "mes=2026-12&tamanho=101, tamanho, O tamanho vai de 1 a 100."
  })
  @DisplayName("CA10: parâmetro inválido da listagem é recusado no campo")
  void parametroInvalido(String consulta, String campo, String mensagem) {
    HttpResponse<String> resposta = dona.get(LANCAMENTOS + "?" + consulta);

    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(400);
    assertThat(json(resposta).get("erros").get(campo).asString()).isEqualTo(mensagem);
  }

  @Test
  @DisplayName("Identificador que não é número é 400 no campo id")
  void idInvalido() {
    HttpResponse<String> resposta = dona.get(LANCAMENTOS + "/abc");

    assertThat(resposta.statusCode()).isEqualTo(400);
    assertThat(json(resposta).get("erros").get("id").asString()).isEqualTo("Valor inválido.");
  }

  @Test
  @DisplayName("CA11: o banco novo traz as oito categorias")
  void categorias() {
    JsonNode categorias = json(dona.get("/api/financas/categorias"));

    assertThat(categorias.valueStream().map(c -> c.get("nome").asString()))
        .containsExactly(
            "Mercado",
            "Transporte",
            "Moradia",
            "Contas",
            "Saúde",
            "Lazer",
            "Restaurante",
            "Outros");
  }
}
