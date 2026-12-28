package dev.prumo.tarefas;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.http.HttpResponse;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

class OrdemTests extends TesteDeTarefas {

  @Test
  @DisplayName("CA11: a ordem nova é mantida, só na seção pedida, e a próxima entra no fim")
  void ordemMantida() {
    long a = diaria("A");
    long b = diaria("B");
    long c = diaria("C");
    avulsa("X", null);
    avulsa("Y", null);

    HttpResponse<String> resposta = reordenar(dona, "DIARIA", c, a, b);

    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(200);
    assertThat(json(resposta)).isEqualTo(doDia(dona));
    diaria("D");
    irPara(AMANHA);
    assertThat(titulos("diarias")).containsExactly("C", "A", "B", "D");
    irPara(HOJE);
    assertThat(titulos("avulsas")).containsExactly("X", "Y");
  }

  @Test
  @DisplayName("CA11: a seção de avulsas também se reordena, ignorando as que já saíram")
  void avulsas() {
    avulsa("Ontem", null);
    irPara(AMANHA);
    long x = avulsa("X", null);
    long y = avulsa("Y", "2026-12-30");

    assertThat(reordenar(dona, "AVULSA", y, x).statusCode()).isEqualTo(200);
    assertThat(titulos("avulsas")).containsExactly("Y", "X");
  }

  @Test
  @DisplayName("CA11: lista que não é a seção de hoje é 409 e a ordem não muda")
  void listaDesatualizada() {
    long a = diaria("A");
    long b = diaria("B");
    long avulsa = avulsa("X", null);

    for (HttpResponse<String> resposta :
        new HttpResponse[] {
          reordenar(dona, "DIARIA", b),
          reordenar(dona, "DIARIA", b, a, avulsa),
          reordenar(dona, "DIARIA", b, a, a + 1000),
          reordenar(dona, "AVULSA", b)
        }) {
      assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(409);
      assertThat(json(resposta).get("codigo").asString()).isEqualTo("LISTA_DESATUALIZADA");
    }
    assertThat(titulos("diarias")).containsExactly("A", "B");
  }

  @Test
  @DisplayName("CA11: ids repetidos, ausentes ou nulos são 400")
  void listaInvalida() {
    long a = diaria("A");
    diaria("B");

    assertErro(reordenar(dona, "DIARIA", a, a), "Há tarefas repetidas.");
    assertErro(reordenar(dona, "DIARIA", a, null), "Informe a ordem.");
    assertErro(
        escrever(dona, "PUT", TAREFAS + "/ordem", "{\"tipo\":\"DIARIA\"}"), "Informe a ordem.");
    assertThat(titulos("diarias")).containsExactly("A", "B");
  }

  private static void assertErro(HttpResponse<String> resposta, String mensagem) {
    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(400);
    assertThat(json(resposta).get("erros").toString()).contains(mensagem);
  }
}
