package dev.prumo.treino;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.http.HttpResponse;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

class SemanaTests extends TesteDeTreino {

  private static final String VAZIA =
      "SEGUNDA=- TERCA=- QUARTA=- QUINTA=- SEXTA=- SABADO=- DOMINGO=-";

  @Test
  @DisplayName("CA6: sem escolha, os sete dias são descanso")
  void semEscolha() {
    assertThat(semana(dona)).isEqualTo(VAZIA);
  }

  @Test
  @DisplayName("CA6: o dia fica com uma ficha só, e a mesma ficha vale em vários dias")
  void escolhe() {
    long a = criar("A");
    long b = criar("B");

    escolher(dona, "SEGUNDA", a);
    escolher(dona, "QUINTA", a);
    HttpResponse<String> resposta = escolher(dona, "SEGUNDA", b);

    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(200);
    assertThat(json(resposta)).isEqualTo(ler(dona, SEMANA));
    assertThat(semana(dona))
        .isEqualTo("SEGUNDA=B TERCA=- QUARTA=- QUINTA=A SEXTA=- SABADO=- DOMINGO=-");
    assertThat(contar("plano_semana")).isEqualTo(2);
  }

  @Test
  @DisplayName("CA6: escolher descanso tira a ficha só daquele dia, também se repetido")
  void descanso() {
    long a = criar("A");
    escolher(dona, "SABADO", a);
    escolher(dona, "DOMINGO", a);

    assertThat(descansar(dona, "SABADO").statusCode()).isEqualTo(200);
    assertThat(descansar(dona, "SABADO").statusCode()).isEqualTo(200);

    assertThat(semana(dona)).endsWith("SABADO=- DOMINGO=A");
  }

  @ParameterizedTest
  @ValueSource(strings = {"{}", "{\"fichaId\":null}", "{\"fichaId\":\"x\"}"})
  @DisplayName("CA6: escolha sem ficha é recusada e o dia fica como estava")
  void semFicha(String corpo) {
    escolher(dona, "SEGUNDA", criar("A"));

    assertThat(escrever(dona, "PUT", SEMANA + "/SEGUNDA", corpo).statusCode()).isEqualTo(400);

    assertThat(semana(dona)).startsWith("SEGUNDA=A");
  }

  @Test
  @DisplayName("CA6: dia inexistente é 400, e ficha inexistente é 404")
  void invalidos() {
    long a = criar("A");

    assertThat(escolher(dona, "FERIADO", a).statusCode()).isEqualTo(400);
    assertThat(escolher(dona, "SEGUNDA", a + 1000).statusCode()).isEqualTo(404);
    assertThat(semana(dona)).isEqualTo(VAZIA);
  }

  @Test
  @DisplayName("CA7: os dias da ficha excluída viram descanso, e os das outras ficam")
  void excluida() {
    long a = criar("A", exercicio("Supino"));
    long b = criar("B");
    escolher(dona, "SEGUNDA", a);
    escolher(dona, "TERCA", b);
    escolher(dona, "SEXTA", a);

    assertThat(excluir(dona, a).statusCode()).isEqualTo(204);

    assertThat(semana(dona))
        .isEqualTo("SEGUNDA=- TERCA=B QUARTA=- QUINTA=- SEXTA=- SABADO=- DOMINGO=-");
    assertThat(ler(dona, FICHAS).get("fichas")).hasSize(1);
    assertThat(dona.get(FICHAS + "/" + a).statusCode()).isEqualTo(404);
    assertThat(editar(dona, a, ficha("Volta", null)).statusCode()).isEqualTo(404);
    assertThat(excluir(dona, a).statusCode()).isEqualTo(404);
    assertThat(escolher(dona, "SEGUNDA", a).statusCode()).isEqualTo(404);
  }

  @Test
  @DisplayName("CA7: a ficha excluída e os exercícios continuam no banco, para o histórico")
  void preservada() {
    long a = criar("A", exercicio("Supino"));

    excluir(dona, a);

    assertThat(contar("ficha")).isEqualTo(1);
    assertThat(contar("ficha_exercicio")).isEqualTo(1);
    assertThat(contar("exercicio")).isEqualTo(1);
  }
}
