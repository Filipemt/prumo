package dev.prumo.treino;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.http.HttpResponse;
import java.util.stream.Stream;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;
import tools.jackson.databind.JsonNode;

class ValidacaoTests extends TesteDeTreino {

  private static final String LONGO = "a".repeat(201);
  private static final String VALIDO = exercicio("Supino");

  static Stream<Arguments> invalidos() {
    return Stream.of(
        Arguments.of(ficha("", null, VALIDO), "nome"),
        Arguments.of(ficha(" \u00a0 ", null, VALIDO), "nome"),
        Arguments.of(ficha(null, null, VALIDO), "nome"),
        Arguments.of(ficha(LONGO, null, VALIDO), "nome"),
        Arguments.of(ficha("A\u0000", null, VALIDO), "nome"),
        Arguments.of(ficha("A", LONGO, VALIDO), "descricao"),
        Arguments.of(ficha("A", null, VALIDO).replace("\"A\"", "\"a\\ud800b\""), "nome"),
        Arguments.of(
            ficha("A", null, exercicio("S").replace("\"S\"", "\"\\udc00\"")), "exercicios[0].nome"),
        Arguments.of(ficha("A", null, VALIDO, exercicio(" ")), "exercicios[1].nome"),
        Arguments.of(ficha("A", null, exercicio(LONGO)), "exercicios[0].nome"),
        Arguments.of(ficha("A", null, exercicio("S", 0, 1, 0, false)), "exercicios[0].series"),
        Arguments.of(ficha("A", null, exercicio("S", 1, 0, 0, false)), "exercicios[0].repeticoes"),
        Arguments.of(
            ficha("A", null, exercicio("S", 1, 1, -1, false)), "exercicios[0].descansoSegundos"),
        Arguments.of(ficha("A", null, exercicio("S", null, 1, 0, false)), "exercicios[0].series"),
        Arguments.of(
            ficha("A", null, exercicio("S", 1, null, 0, false)), "exercicios[0].repeticoes"),
        Arguments.of(
            ficha("A", null, exercicio("S", 1, 1, null, false)), "exercicios[0].descansoSegundos"),
        Arguments.of(ficha("A", null, exercicio("S", 1, 1, 0, null)), "exercicios[0].pesoDoCorpo"),
        Arguments.of(ficha("A", null, exercicio("S", 1.5, 1, 0, false)), "exercicios"),
        Arguments.of(ficha("A", null, "null"), "exercicios[0]"),
        Arguments.of("{\"nome\":\"A\"}", "exercicios"),
        Arguments.of(
            ficha("A", null, Stream.generate(() -> VALIDO).limit(101).toArray(String[]::new)),
            "exercicios"));
  }

  @ParameterizedTest(name = "{index}: {1}")
  @MethodSource("invalidos")
  @DisplayName("CA3: pedido inválido é recusado no campo certo, e nada é gravado")
  void criacaoRecusada(String corpo, String campo) {
    HttpResponse<String> resposta = dona.post(FICHAS, corpo);

    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(400);
    assertThat(json(resposta).get("erros").has(campo)).as(resposta.body()).isTrue();
    assertThat(contar("ficha")).isZero();
    assertThat(contar("ficha_exercicio")).isZero();
    assertThat(contar("exercicio")).isZero();
  }

  @ParameterizedTest(name = "{index}: {1}")
  @MethodSource("invalidos")
  @DisplayName("CA3: edição inválida deixa a ficha como estava")
  void edicaoRecusada(String corpo, String campo) {
    long id = criar("Treino A", VALIDO);
    JsonNode antes = ler(dona, FICHAS + "/" + id);

    assertThat(editar(dona, id, corpo).statusCode()).isEqualTo(400);

    assertThat(ler(dona, FICHAS + "/" + id)).isEqualTo(antes);
    assertThat(contar("exercicio")).isEqualTo(1);
  }

  @Test
  @DisplayName("CA3: 200 caracteres, contados por símbolo, e os valores mínimos são aceitos")
  void limitesValidos() {
    String limite = "🏋".repeat(200);

    HttpResponse<String> resposta =
        dona.post(FICHAS, ficha(limite, limite, exercicio(limite, 1, 1, 0, false)));

    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(201);
  }
}
