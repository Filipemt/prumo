package dev.prumo.treino;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.http.HttpResponse;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import tools.jackson.databind.JsonNode;

class MarcacaoTests extends TesteDeSessao {

  @Test
  @DisplayName("CA4: marca, desmarca e grava a carga decimal e opcional, sem mudar a ficha")
  void marcaEDesmarca() {
    long a = criar("Treino A", supino(), barra());
    String ficha = dona.get(FICHAS + "/" + a).body();
    long sessao = iniciado(a);

    assertThat(linhas(marcado(sessao, 1, true, 82.75)))
        .containsExactly("Supino feito 82.75/-", "Barra fixa aberto -/-");
    assertThat(linhas(marcado(sessao, 2, true, null)))
        .containsExactly("Supino feito 82.75/-", "Barra fixa feito -/-");
    assertThat(linhas(marcado(sessao, 1, false, 82.75)))
        .containsExactly("Supino aberto 82.75/-", "Barra fixa feito -/-");
    marcado(sessao, 1, true, null);

    assertThat(linhas(ler(dona, HOJE).get("treinos").get(0)))
        .containsExactly("Supino feito -/-", "Barra fixa feito -/-");
    assertThat(dona.get(FICHAS + "/" + a).body()).isEqualTo(ficha);
  }

  @Test
  @DisplayName("CA4: exercício de peso do corpo não aceita carga")
  void pesoDoCorpoSemCarga() {
    long sessao = iniciado(criar("Treino A", barra()));

    HttpResponse<String> resposta = marcar(dona, sessao, 1, true, 10);

    assertThat(resposta.statusCode()).isEqualTo(400);
    assertThat(json(resposta).get("erros").get("carga").asString())
        .isEqualTo("Exercício de peso do corpo não tem carga.");
    assertThat(linhas(ler(dona, HOJE).get("treinos").get(0)))
        .containsExactly("Barra fixa aberto -/-");
  }

  @ParameterizedTest
  @CsvSource({
    "true, -0.01, carga",
    "true, 10000, carga",
    "true, 80.123, carga",
    "true, 1e400, carga",
    "true, '\"muito\"', carga",
    "null, 80, feito",
    "'\"talvez\"', 80, feito"
  })
  @DisplayName("Carga fora da faixa ou marcação inválida são recusadas no campo e nada é gravado")
  void pedidoInvalido(String feito, String carga, String campo) {
    long sessao = iniciado(criar("Treino A", supino()));

    HttpResponse<String> resposta = marcar(dona, sessao, 1, feito, carga);

    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(400);
    assertThat(json(resposta).get("erros").has(campo)).isTrue();
    assertThat(linhas(ler(dona, HOJE).get("treinos").get(0))).containsExactly("Supino aberto -/-");
  }

  @ParameterizedTest
  @CsvSource({"0", "0.5", "9999.99"})
  @DisplayName("CA4: os limites da carga são aceitos")
  void limitesDaCarga(String carga) {
    long sessao = iniciado(criar("Treino A", supino()));

    JsonNode gravado = marcado(sessao, 1, true, carga).get("exercicios").get(0).get("carga");

    assertThat(numero(gravado)).isEqualByComparingTo(carga);
  }

  @Test
  @DisplayName("Posição que o treino não tem é recusada")
  void posicaoInexistente() {
    long sessao = iniciado(criar("Treino A", supino()));

    for (int posicao : new int[] {0, 2}) {
      HttpResponse<String> resposta = marcar(dona, sessao, posicao, true, 80);
      assertThat(resposta.statusCode()).isEqualTo(404);
      assertThat(json(resposta).get("detail").asString()).isEqualTo("Exercício não encontrado.");
    }
  }

  @Test
  @DisplayName("Editar, renomear ou excluir a ficha não muda o treino iniciado")
  void nomesDaEpoca() {
    long a = criar("Treino A", supino(), barra());
    iniciado(a);

    editar(dona, a, ficha("Treino novo", null, exercicio("Remada")));
    excluir(dona, a);

    JsonNode treino = ler(dona, HOJE).get("treinos").get(0);
    assertThat(treino.get("fichaNome").asString()).isEqualTo("Treino A");
    assertThat(linhas(treino)).containsExactly("Supino aberto -/-", "Barra fixa aberto -/-");
    assertThat(treino.get("exercicios").get(0).get("series").asInt()).isEqualTo(4);
  }
}
