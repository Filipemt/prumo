package dev.prumo.tarefas;

import static org.assertj.core.api.Assertions.assertThat;

import java.net.http.HttpResponse;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

class EdicaoERemocaoTests extends TesteDeTarefas {

  @Test
  @DisplayName("CA9: o título novo vale de hoje em diante, e os dias já registrados ficam")
  void tituloDaEpoca() {
    long id = diaria("Título antigo");
    marcar(dona, id, HOJE);
    irPara(AMANHA);
    marcar(dona, id, AMANHA);

    HttpResponse<String> resposta = editar(dona, id, " Título novo ", null);

    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(200);
    assertThat(json(resposta).get("titulo").asString()).isEqualTo("Título novo");
    assertThat(json(resposta).get("concluida").asBoolean()).isTrue();
    assertThat(conclusoes(id))
        .containsExactly("2026-12-22 Título antigo", "2026-12-23 Título novo");
  }

  @Test
  @DisplayName("CA9: editar o prazo muda até quando aparece, sem mudar posição nem tipo")
  void editarPrazo() {
    long primeira = avulsa("Primeira", null);
    avulsa("Segunda", null);

    assertThat(editar(dona, primeira, "Primeira", "2026-12-24").statusCode()).isEqualTo(200);

    assertThat(titulos("avulsas")).containsExactly("Primeira", "Segunda");
    irPara("2026-12-24");
    assertThat(titulos("avulsas")).containsExactly("Primeira");
  }

  @Test
  @DisplayName("CA2: edição inválida é 400 e nada muda")
  void edicaoInvalida() {
    long id = avulsa("Original", AMANHA);
    long fixa = diaria("Fixa");

    for (HttpResponse<String> resposta :
        new HttpResponse[] {
          editar(dona, id, "  ", AMANHA),
          editar(dona, id, "a".repeat(201), AMANHA),
          editar(dona, id, "Mudou", ONTEM),
          editar(dona, fixa, "Mudou", AMANHA)
        }) {
      assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(400);
    }
    assertThat(titulos("avulsas")).containsExactly("Original");
    assertThat(titulos("diarias")).containsExactly("Fixa");
    assertThat(doDia(dona).get("avulsas").get(0).get("prazo").asString()).isEqualTo(AMANHA);
  }

  @Test
  @DisplayName("CA10: removida sai de hoje em diante, e o que foi concluído fica, inclusive hoje")
  void removerMantemHistorico() {
    long id = diaria("Some daqui");
    diaria("Fica");
    marcar(dona, id, HOJE);
    irPara(AMANHA);
    marcar(dona, id, AMANHA);

    assertThat(remover(dona, id).statusCode()).isEqualTo(204);

    assertThat(titulos("diarias")).containsExactly("Fica");
    irPara("2026-12-24");
    assertThat(titulos("diarias")).containsExactly("Fica");
    assertThat(conclusoes(id)).containsExactly("2026-12-22 Some daqui", "2026-12-23 Some daqui");
  }

  @Test
  @DisplayName("CA10: depois de removida, a tarefa não se edita, marca nem remove")
  void removidaNaoExiste() {
    long id = avulsa("Removida", AMANHA);
    remover(dona, id);

    assertNaoEncontrada(editar(dona, id, "Volta", null));
    assertNaoEncontrada(marcar(dona, id, HOJE));
    assertNaoEncontrada(desmarcar(dona, id, HOJE));
    assertNaoEncontrada(remover(dona, id));
  }

  @Test
  @DisplayName("Tarefa que já saiu das de hoje não se edita, marca nem remove")
  void foraDeHoje() {
    long id = avulsa("Venceu", HOJE);
    irPara(AMANHA);

    assertNaoEncontrada(editar(dona, id, "Venceu", "2026-12-30"));
    assertNaoEncontrada(marcar(dona, id, AMANHA));
    assertNaoEncontrada(remover(dona, id));
    assertThat(titulos("avulsas")).isEmpty();
  }

  private static void assertNaoEncontrada(HttpResponse<String> resposta) {
    assertThat(resposta.statusCode()).as(resposta.body()).isEqualTo(404);
    assertThat(json(resposta).get("detail").asString()).isEqualTo("Tarefa não encontrada.");
  }
}
