package dev.prumo.financas;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.http.HttpResponse;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;
import tools.jackson.databind.JsonNode;

class LancamentoTests extends TesteDeFinancas {

  @Test
  @DisplayName("CA1: o lançamento criado volta com saldo e total do mês atualizados")
  void criaEDevolveTotais() {
    JsonNode resposta = criar(dona, "GASTO", "45.90", "2026-12-10");

    JsonNode lancamento = resposta.get("lancamento");
    assertThat(lancamento.get("tipo").asString()).isEqualTo("GASTO");
    assertThat(lancamento.get("valor").decimalValue()).isEqualByComparingTo("45.90");
    assertThat(lancamento.get("categoria").get("nome").asString()).isEqualTo("Mercado");
    assertThat(lancamento.get("descricao").asString()).isEqualTo("item fictício");
    assertThat(lancamento.get("data").asString()).isEqualTo("2026-12-10");
    assertThat(resposta.get("totais").get("mes").asString()).isEqualTo("2026-12");
    assertTotais(resposta.get("totais"), "-45.90", "0", "45.90");
    HttpResponse<String> lido = dona.get(LANCAMENTOS + "/" + lancamento.get("id").asLong());
    assertThat(json(lido)).isEqualTo(lancamento);
  }

  @Test
  @DisplayName("CA1: o total do mês é o do mês da data do lançamento, e só com os gastos dele")
  void totalDoMesDoLancamento() {
    criar(dona, "GASTO", "1.00", "2026-10-31");
    criar(dona, "GASTO", "2.00", "2026-11-01");
    criar(dona, "GASTO", "4.00", "2026-11-30");
    criar(dona, "GASTO", "8.00", "2026-12-01");
    criar(dona, "RECEITA", "100.00", "2026-11-15");

    JsonNode totais = criar(dona, "GASTO", "16.00", "2026-11-15").get("totais");

    assertThat(totais.get("mes").asString()).isEqualTo("2026-11");
    assertTotais(totais, "69.00", "0", "22.00");
  }

  @Test
  @DisplayName("CA1: centavos somam sem erro de arredondamento e saem com 2 casas")
  void centavosExatos() {
    criar(dona, "RECEITA", "0.1", null);
    criar(dona, "RECEITA", "0.20", null);

    HttpResponse<String> resposta = dona.post(LANCAMENTOS, corpo("GASTO", "0.3", null));

    assertThat(resposta.body()).contains("\"valor\":0.30", "\"saldo\":0.00", "\"gastoDoMes\":0.30");
  }

  @Test
  @DisplayName("CA1: o maior valor que cabe na coluna é aceito sem perder centavos")
  void maiorValor() {
    HttpResponse<String> resposta =
        dona.post(LANCAMENTOS, corpo("RECEITA", "999999999999.99", null));

    assertThat(resposta.statusCode()).isEqualTo(201);
    assertThat(resposta.body()).contains("\"saldo\":999999999999.99");
  }

  @ParameterizedTest
  @CsvSource({
    "null, Informe o valor.",
    "0, O valor deve ser maior que zero.",
    "-0.01, O valor deve ser maior que zero.",
    "0.001, Use até 12 dígitos inteiros e 2 casas decimais.",
    "1000000000000, Use até 12 dígitos inteiros e 2 casas decimais.",
    "1e400, Use até 12 dígitos inteiros e 2 casas decimais.",
    "\"dez\", Valor inválido."
  })
  @DisplayName("CA1: valor que não é positivo com até 2 casas é recusado no campo")
  void valorInvalido(String valor, String mensagem) {
    HttpResponse<String> resposta = dona.post(LANCAMENTOS, corpo("RECEITA", valor, null));

    assertErroNoCampo(resposta, "valor", mensagem);
  }

  @ParameterizedTest
  @CsvSource({
    "1e2147483647, Use até 12 dígitos inteiros e 2 casas decimais.",
    "1e999999999, Use até 12 dígitos inteiros e 2 casas decimais.",
    "1e-2147483647, Use até 12 dígitos inteiros e 2 casas decimais.",
    "1e2147483648, Valor inválido.",
    "1e99999999999, Valor inválido."
  })
  @DisplayName("CA1: valor com expoente enorme é recusado no campo, sem erro 500")
  void expoenteEnorme(String valor, String mensagem) {
    assertErroNoCampo(dona.post(LANCAMENTOS, corpo("RECEITA", valor, null)), "valor", mensagem);
  }

  @ParameterizedTest
  @ValueSource(strings = {"1.5", "1.0", "1e0"})
  @DisplayName("CA2: identificador de categoria fracionário é recusado, sem arredondar")
  void categoriaFracionaria(String id) {
    String corpo = "{\"tipo\":\"GASTO\",\"valor\":1,\"categoriaId\":%s}".formatted(id);

    assertErroNoCampo(dona.post(LANCAMENTOS, corpo), "categoriaId", "Valor inválido.");
  }

  @ParameterizedTest
  @ValueSource(strings = {"\"12.50\"", "\"1e2147483647\"", "\"\"", "true", "[1]"})
  @DisplayName("CA1: valor que não é número JSON é recusado no campo")
  void valorQueNaoENumero(String valor) {
    assertErroNoCampo(
        dona.post(LANCAMENTOS, corpo("RECEITA", valor, null)), "valor", "Valor inválido.");
  }

  @ParameterizedTest
  @ValueSource(strings = {"\"AJUSTE\"", "0", "null"})
  @DisplayName("CA1: tipo que não é um dos quatro nomes é recusado no campo")
  void tipoInvalido(String tipo) {
    HttpResponse<String> resposta =
        dona.post(LANCAMENTOS, "{\"tipo\":%s,\"valor\":1}".formatted(tipo));

    assertThat(resposta.statusCode()).isEqualTo(400);
    assertThat(json(resposta).get("erros").has("tipo")).as(resposta.body()).isTrue();
    assertThat(gravados()).isZero();
  }

  @Test
  @DisplayName("CA2: gasto sem categoria recebe erro no campo")
  void gastoSemCategoria() {
    HttpResponse<String> resposta = dona.post(LANCAMENTOS, "{\"tipo\":\"GASTO\",\"valor\":1}");

    assertErroNoCampo(resposta, "categoriaId", "Escolha a categoria do gasto.");
  }

  @ParameterizedTest
  @ValueSource(strings = {"RECEITA", "INVESTIMENTO", "RESGATE"})
  @DisplayName("CA2: outro tipo com categoria recebe erro no campo")
  void outroTipoComCategoria(String tipo) {
    String corpo =
        "{\"tipo\":\"%s\",\"valor\":1,\"categoriaId\":%d}".formatted(tipo, categoria("Lazer"));

    assertErroNoCampo(dona.post(LANCAMENTOS, corpo), "categoriaId", "Só gasto tem categoria.");
  }

  @Test
  @DisplayName("CA2: categoria que não existe recebe erro no campo")
  void categoriaInexistente() {
    String corpo = "{\"tipo\":\"GASTO\",\"valor\":1,\"categoriaId\":999999}";

    assertErroNoCampo(dona.post(LANCAMENTOS, corpo), "categoriaId", "Categoria não encontrada.");
  }

  @ParameterizedTest
  @ValueSource(
      strings = {"", ",\"descricao\":null", ",\"descricao\":\"\"", ",\"descricao\":\"  \""})
  @DisplayName("CA4: com a descrição vazia ou ausente o lançamento é aceito")
  void descricaoVazia(String campo) {
    HttpResponse<String> resposta =
        dona.post(LANCAMENTOS, "{\"tipo\":\"RECEITA\",\"valor\":1%s}".formatted(campo));

    assertThat(resposta.statusCode()).isEqualTo(201);
    assertThat(json(resposta).get("lancamento").get("descricao").asString()).isEmpty();
    assertThat(json(resposta).get("lancamento").get("categoria").isNull()).isTrue();
  }

  @Test
  @DisplayName("CA4: a descrição tem até 200 caracteres e nenhum caractere nulo")
  void descricaoNoLimite() {
    String modelo = "{\"tipo\":\"RECEITA\",\"valor\":1,\"descricao\":\"%s\"}";

    assertThat(dona.post(LANCAMENTOS, modelo.formatted("d".repeat(200))).statusCode())
        .isEqualTo(201);
    assertErroNoCampo(
        dona.post(LANCAMENTOS, modelo.formatted("d".repeat(201))),
        "descricao",
        "Use até 200 caracteres.",
        1);
    assertErroNoCampo(
        dona.post(LANCAMENTOS, modelo.formatted("a\\u0000b")),
        "descricao",
        "A descrição tem caracteres inválidos.",
        1);
  }

  @Test
  @DisplayName("CA5: o investimento sai do saldo e entra no investido; o resgate faz o inverso")
  void investimentoEResgate() {
    criar(dona, "RECEITA", "500.00", null);

    assertTotais(criar(dona, "INVESTIMENTO", "200.00", null).get("totais"), "300", "200", "0");
    assertTotais(criar(dona, "RESGATE", "50.00", null).get("totais"), "350", "150", "0");
  }

  @Test
  @DisplayName("CA6: um gasto maior que o saldo é aceito e o saldo fica negativo")
  void saldoNegativo() {
    criar(dona, "RECEITA", "10.00", null);

    assertTotais(criar(dona, "GASTO", "25.00", null).get("totais"), "-15", "0", "25");
  }

  @Test
  @DisplayName("Corpo que não é JSON responde 400 em português, sem detalhe interno")
  void corpoIlegivel() {
    HttpResponse<String> resposta = dona.post(LANCAMENTOS, "{\"tipo\":");

    assertThat(resposta.statusCode()).isEqualTo(400);
    assertThat(json(resposta).get("detail").asString()).isEqualTo("Corpo da requisição inválido.");
  }

  @Test
  @DisplayName("Sem sessão é 401, e sem CSRF a escrita é 403; nada é gravado")
  void exigeSessaoECsrf() {
    String corpo = corpo("RECEITA", "1", null);

    var anonimo = new dev.prumo.conta.TestBrowser(port);
    assertThat(anonimo.get(LANCAMENTOS + "?mes=2026-12").statusCode()).isEqualTo(401);
    assertThat(anonimo.post(LANCAMENTOS, corpo).statusCode()).isEqualTo(401);
    assertThat(dona.send("POST", LANCAMENTOS, corpo).statusCode()).isEqualTo(403);
    assertThat(gravados()).isZero();
  }

  private void assertErroNoCampo(HttpResponse<String> resposta, String campo, String mensagem) {
    assertErroNoCampo(resposta, campo, mensagem, 0);
  }

  private void assertErroNoCampo(
      HttpResponse<String> resposta, String campo, String mensagem, long gravadosAntes) {
    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(400);
    assertThat(resposta.headers().firstValue("Content-Type")).hasValue("application/problem+json");
    assertThat(json(resposta).get("instance").asString()).isEqualTo(LANCAMENTOS);
    assertThat(json(resposta).get("erros").get(campo).asString()).isEqualTo(mensagem);
    assertThat(gravados()).isEqualTo(gravadosAntes);
  }
}
